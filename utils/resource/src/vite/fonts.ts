import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chunk } from "es-toolkit";
import type { Importer } from "sass-embedded";
import { loadConfigFromFile, normalizePath } from "vite";
import type { ResolvedConfig, ViteDevServer } from "vite";
import type { SubsetBundlePlugin } from "vite-plugin-font/dist/subset/SubsetBundlePlugin.js";
import type { FontConfig } from "../types.ts";
import { assertFontEngine, fontEngine } from "../utils/fontEngine.ts";
import { resolveAlias } from "../utils/resolveAlias.ts";

const FONT_URL = /url\(["']?([^"')]+)["']?\)/g;

type FontResource = {
	file: string;
	dependencies: Set<string>;
	engine?: SubsetBundlePlugin;
	compilation?: Promise<string>;
};

/** Adapt upstream font compilation to the resource plugin's Sass mixin interface. */
export function fontResources() {
	let config: ResolvedConfig;
	let dir: string;
	let server: ViteDevServer | undefined;
	let watchFile: (file: string) => void = () => {};
	const fonts = new Map<string, FontResource>();

	function watch(resource: FontResource, file: string) {
		resource.dependencies.add(file);
		watchFile(file);
		server?.watcher.add(file);
	}

	async function compile(resource: FontResource): Promise<string> {
		await assertFontEngine();

		const { options, configFile } = await loadFontConfig(resource);
		const { engine, subset } = await prepareFontEngine(resource, options, configFile);
		const { css, output } = await buildFont(resource.file, options, engine, subset);

		return generateFontScss(css, output);
	}

	async function loadFontConfig(resource: FontResource) {
		const configFile = resource.file.replace(/\.(otf|ttf)$/i, ".config.ts");
		watch(resource, resource.file);
		watch(resource, configFile);

		let options: FontConfig = {};
		if (await exists(configFile)) {
			const loaded = await loadConfigFromFile(
				{ command: config.command, mode: config.mode },
				configFile,
				config.root,
			);
			if (!loaded) throw new Error(`[android-resource] Cannot load ${configFile}`);
			options = loaded.config as FontConfig;
			for (const dependency of loaded.dependencies) watch(resource, dependency);
		}

		return { options, configFile };
	}

	async function prepareFontEngine(
		resource: FontResource,
		options: FontConfig,
		configFile: string,
	) {
		const { SubsetBundlePlugin } =
			await import("vite-plugin-font/dist/subset/SubsetBundlePlugin.js");

		// Include source bytes and settings: upstream's own cache only keys by filename.
		const key = createHash("sha256")
			.update("font-resource-v2:cn-font-split@7.4.3:vite-plugin-font@5.1.2")
			.update(`:native@${fontEngine.version}`)
			.update(resource.file)
			.update(await fs.readFile(resource.file))
			.update(JSON.stringify(options))
			.digest("hex");

		const scanFiles =
			options.scanFiles === undefined
				? undefined
				: [options.scanFiles].flat().map((pattern) => normalizePath(path.resolve(dir, pattern)));
		const engine = new SubsetBundlePlugin({
			cacheDir: path.join(config.cacheDir, "android-resource", "fonts", key),
			scanFiles,
			// Absolute exclusions also cover sibling packages when Vite starts in apps/app.
			ignore: ["node_modules", "dist", ".git", "coverage", "build", "out"].map((name) =>
				normalizePath(path.join(path.parse(dir).root, "**", name, "**")),
			),
		});
		resource.engine = engine;

		if (scanFiles) {
			// Reuse upstream text scanning and character hashing; a fresh instance also
			// removes characters deleted since the previous compilation.
			await engine.createSubsetsHash();
			for (const pattern of scanFiles) {
				const firstGlob = pattern.search(/[?*[{]/);
				const scanRoot = firstGlob < 0 ? pattern : path.dirname(pattern.slice(0, firstGlob) + "_");
				server?.watcher.add(scanRoot);
			}
		} else {
			engine.subsets = options.subsets;
		}

		const subset = scanFiles !== undefined || options.subsets !== undefined;
		if (subset && !engine.subsets?.some((characters) => characters.length)) {
			throw new Error(`[android-resource] ${configFile}: no characters selected`);
		}

		return { engine, subset };
	}

	const importer: Importer<"async"> = {
		async canonicalize(url, context) {
			let candidate: string;
			if (url.startsWith("file:")) candidate = fileURLToPath(url);
			else {
				const resolved = resolveAlias(url, config.resolve.alias);

				const containing = context.containingUrl;
				if (!path.isAbsolute(resolved) && containing?.protocol !== "file:") return null;
				candidate = path.resolve(
					containing?.protocol === "file:" ? path.dirname(fileURLToPath(containing)) : dir,
					resolved,
				);
			}
			if (path.dirname(candidate) !== dir) return null;

			const name = path.basename(candidate).replace(/\.scss$/, "");
			const entries = await fs.readdir(dir).catch((error: NodeJS.ErrnoException) => {
				if (error.code === "ENOENT") return [];
				throw error;
			});
			const sources = entries
				.filter((file) => /\.(otf|ttf)$/i.test(file) && path.parse(file).name === name)
				.map((file) => path.join(dir, file));

			if (!sources.length) return null;
			if (sources.length > 1) throw new Error(`[android-resource] Ambiguous font: ${candidate}`);

			const scss = path.join(dir, `${name}.scss`);
			if (await exists(scss))
				throw new Error(`[android-resource] Font SCSS already exists: ${scss}`);
			if (!fonts.has(scss)) fonts.set(scss, { file: sources[0]!, dependencies: new Set() });

			return pathToFileURL(scss);
		},

		async load(url) {
			const resource = fonts.get(fileURLToPath(url));
			if (!resource) return null;

			resource.compilation ??= compile(resource).catch((error) => {
				resource.compilation = undefined;
				throw error;
			});

			return { contents: await resource.compilation, syntax: "scss", sourceMapUrl: url };
		},
	};

	return {
		config: () => ({ css: { preprocessorOptions: { scss: { importers: [importer] } } } }),

		configResolved(resolved: ResolvedConfig, resourceDir: string) {
			config = resolved;
			dir = path.resolve(config.root, resourceDir);
		},

		setWatchFile(callback: (file: string) => void) {
			watchFile = callback;
		},

		invalidate(file: string) {
			const affected: string[] = [];
			for (const [scss, resource] of fonts) {
				if (!resource.dependencies.has(file) && !resource.engine?.isMatchScanArea(file)) continue;

				resource.compilation = undefined;
				affected.push(scss);
			}

			return affected;
		},

		configureServer(devServer: ViteDevServer) {
			server = devServer;
		},
	};
}

async function buildFont(
	file: string,
	options: FontConfig,
	engine: SubsetBundlePlugin,
	subset: boolean,
) {
	const input = file + (subset ? "?subsets" : "");
	const output = engine.getCachedPath(input);
	const cached = await readFontCss(output);
	if (cached !== undefined) return { css: cached, output };

	const { fontSplit } = await import("cn-font-split");
	const split = options.split !== false;
	const onlySubset = subset && options.subsetRemainChars !== true;
	await fontSplit({
		input: file,
		outDir: output,
		css: options.css,
		// Preserve the wrapper's 500-character grouping for subset-only fonts.
		subsets: onlySubset ? chunk(engine.subsets!.flat(), 500) : engine.subsets,
		subsetRemainChars: !onlySubset,
		autoSubset: split,
		languageAreas: split && !onlySubset,
		fontFeature: split,
		reduceMins: split && !onlySubset,
		reporter: false,
		testHtml: false,
		silent: true,
	});

	const css = await readFontCss(output);
	if (css === undefined) {
		throw new Error(`[android-resource] Font compilation incomplete: ${file}`);
	}

	return { css, output };
}

/** A usable result consists of CSS and every font file it references. */
async function readFontCss(output: string): Promise<string | undefined> {
	try {
		const css = await fs.readFile(path.join(output, "result.css"), "utf8");
		const assets = [...css.matchAll(FONT_URL)].map((match) => path.resolve(output, match[1]!));
		if (!assets.length) return;

		await Promise.all(assets.map((asset) => fs.access(asset)));
		return css;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return;
		throw error;
	}
}

function generateFontScss(css: string, output: string): string {
	// Let Vite serve/emit each shard. Inline limits must not combine them into CSS.
	const rebased = css.replace(FONT_URL, (_, relative: string) => {
		const asset = path.resolve(output, relative);
		return `url("/@fs/${normalizePath(asset)}?no-inline")`;
	});

	return `// Generated by @sos/utils-resource.\n@mixin styles {\n${rebased}\n}\n`;
}

async function exists(file: string) {
	try {
		await fs.access(file);
		return true;
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code === "ENOENT") return false;
		throw error;
	}
}
