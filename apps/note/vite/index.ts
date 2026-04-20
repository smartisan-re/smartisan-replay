import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import androidResource from "@workspace-packages/android-resource/vite";
import type { Importer } from "sass-embedded";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

const SASS_EXTENSIONS = [".scss", ".sass", ".css"];

/**
 * Resolve a Sass file path by trying common extensions and partial prefixes.
 */
function resolveSassFile(base: string): string | null {
	// If it already has an extension, check directly
	if (SASS_EXTENSIONS.some((ext) => base.endsWith(ext))) {
		return fs.existsSync(base) ? base : null;
	}

	// Try adding extensions
	for (const ext of SASS_EXTENSIONS) {
		if (fs.existsSync(base + ext)) return base + ext;
	}

	// Try partial (underscore prefix)
	const dir = path.dirname(base);
	const name = path.basename(base);
	for (const ext of SASS_EXTENSIONS) {
		const partial = path.join(dir, `_${name}${ext}`);
		if (fs.existsSync(partial)) return partial;
	}

	// Try as directory with index file
	for (const ext of SASS_EXTENSIONS) {
		const index = path.join(base, `index${ext}`);
		if (fs.existsSync(index)) return index;
	}

	return null;
}

/**
 * Vite plugin for consuming `@workspace-apps/note` as source code.
 *
 * - Resolves `@/` imports originating from files inside this package
 *   to the package's own `src/` directory.
 * - Sets up the `androidResource` plugin for this package's resources.
 */
export function vitePresets(): Plugin[] {
	return [
		{
			name: "@workspace-apps/note:alias",
			resolveId: {
				order: "pre",
				async handler(source, importer, options) {
					if (!source.startsWith("@/") || !importer) return;
					if (!importer.startsWith(SRC_PATH + "/")) return;

					const resolved = path.join(SRC_PATH, source.slice(2));
					return this.resolve(resolved, importer, {
						...options,
						skipSelf: true,
					});
				},
			},
		},
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}

/**
 * Sass importer that resolves `@/` imports originating from files
 * inside this package to the package's own `src/` directory.
 *
 * Uses the `Importer` interface (canonicalize + load) instead of
 * `FileImporter` so that relative `@use` from resolved files fall
 * through to Vite's internal importer, which handles CSS `url()` rebasing.
 */
const sassImporter: Importer<"sync"> = {
	canonicalize(url, context) {
		if (!url.startsWith("@/")) return null;

		const containingUrl = context.containingUrl;
		if (!containingUrl) return null;

		const containingPath = containingUrl.protocol === "file:" ? containingUrl.pathname : null;
		if (!containingPath?.startsWith(SRC_PATH + "/")) return null;

		const resolved = path.resolve(SRC_PATH, url.slice(2));
		const found = resolveSassFile(resolved);
		if (!found) return null;

		return pathToFileURL(found);
	},
	load(canonicalUrl) {
		const filePath = fileURLToPath(canonicalUrl);
		const ext = path.extname(filePath);
		return {
			contents: fs.readFileSync(filePath, "utf-8"),
			syntax: ext === ".sass" ? "indented" : ext === ".css" ? "css" : "scss",
			sourceMapUrl: canonicalUrl,
		};
	},
};

export function scssPresets() {
	return {
		importers: [sassImporter],
	};
}
