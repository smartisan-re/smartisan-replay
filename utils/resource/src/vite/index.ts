import fs from "fs/promises";
import path from "path";
import { Batcher } from "@tanstack/pacer";
import { normalizePath, type Plugin, type ResolvedConfig } from "vite";
import { generateNinePatchComponent } from "../libs/nine-patch/generator/index.ts";
import type { NinePatchConfig } from "../libs/nine-patch/types.ts";
import generateVariantComposerComponent from "../libs/variant-composer/index.ts";
import { setModuleLoader } from "../utils/loadConfig.ts";
import { resolveAlias } from "../utils/resolveAlias.ts";
import { NORMAL_IMAGE_EXTENSIONS, parseResourceFilename } from "../utils/variantParser.ts";
import { fontResources } from "./fonts.ts";

type NinePatchTask = { type: "ninePatch"; fileNameWithoutSuffix: string };
type VariantComposerTask = { type: "variantComposer"; resourceName: string };

export default function androidResource(dir: string): Plugin {
	let resolvedDir: string;
	const fonts = fontResources();

	return {
		name: "android-resource-next",
		config: fonts.config,
		buildStart() {
			fonts.setWatchFile((file) => this.addWatchFile(file));
		},

		configResolved(config: ResolvedConfig) {
			resolvedDir = resolveAlias(dir, config.resolve.alias);
			fonts.configResolved(config, resolvedDir);
		},

		hotUpdate({ file, modules }) {
			const affected = new Set(modules);
			for (const scss of fonts.invalidate(file)) {
				// Vite records Sass loadedUrls as dependencies of the consuming styles.
				for (const module of this.environment.moduleGraph.getModulesByFile(normalizePath(scss)) ??
					[]) {
					affected.add(module);
				}
			}

			return [...affected];
		},

		configureServer(server) {
			fonts.configureServer(server);
			setModuleLoader((p) => server.ssrLoadModule(p));

			const batcher = new Batcher<string>(
				async (fileNames) => {
					const ninePatchTasks = new Map<string, NinePatchTask>();
					const variantComposerTasks = new Map<string, VariantComposerTask>();

					for (const fileName of fileNames) {
						const results = classifyFile(fileName);

						if (results.length === 0) {
							console.log(`[android-resource] ignored: ${fileName}`);
							continue;
						}

						for (const result of results) {
							if (result === "skip") continue;

							if (result.type === "ninePatch") {
								ninePatchTasks.set(result.fileNameWithoutSuffix, result);
							} else {
								variantComposerTasks.set(result.resourceName, result);
							}
						}
					}

					// 第一阶段：执行所有 ninePatch 任务
					await Promise.all(
						Array.from(ninePatchTasks.values()).map((task) =>
							processNinePatch(task.fileNameWithoutSuffix, resolvedDir, server).catch((error) => {
								console.error(`[android-resource] ninePatch ${task.fileNameWithoutSuffix}:`, error);
							}),
						),
					);

					// 第二阶段：ninePatch 完成后，执行 variantComposer 任务
					for (const task of variantComposerTasks.values()) {
						processVariantComposer(task.resourceName, resolvedDir, server).catch((error) => {
							console.error(`[android-resource] variantComposer ${task.resourceName}:`, error);
						});
					}
				},
				{ wait: 500 },
			);

			server.watcher.add(resolvedDir);
			server.watcher.on("all", (event, filePath) => {
				if (!filePath.startsWith(resolvedDir + path.sep)) return;
				if (
					event !== "add" &&
					event !== "change" &&
					event !== "unlink" &&
					event !== "addDir" &&
					event !== "unlinkDir"
				)
					return;

				const rel = path.relative(resolvedDir, filePath);
				// 只监听第一层子文件和第一层子文件夹
				if (rel.includes(path.sep)) return;

				batcher.addItem(rel);
			});
		},
	};
}

async function processNinePatch(
	fileNameWithoutSuffix: string,
	dir: string,
	server: import("vite").ViteDevServer,
): Promise<void> {
	const ninePatchPath = path.join(dir, `${fileNameWithoutSuffix}.9.png`);
	const configPath = path.join(dir, `${fileNameWithoutSuffix}.config.ts`);
	const outDir = path.join(dir, `${fileNameWithoutSuffix}`);

	let userConfig: NinePatchConfig | undefined;
	try {
		const configModule = await server.ssrLoadModule(configPath);
		if (configModule.default != null) {
			if (typeof configModule.default !== "object" || Array.isArray(configModule.default)) {
				console.warn(
					`[android-resource] ${fileNameWithoutSuffix}.config.ts: default export is not a valid NinePatchConfig object, ignoring`,
				);
			} else {
				userConfig = configModule.default as NinePatchConfig;
			}
		}
	} catch {
		// config.ts doesn't exist or failed to load — proceed without config
	}

	const resourceInfo = parseResourceFilename(`${fileNameWithoutSuffix}.9.png`);

	console.log(`[android-resource] ${resourceInfo.variant.name}`);

	const buffer = await fs.readFile(ninePatchPath);
	const result = await generateNinePatchComponent(buffer, {
		purposeResolution: resourceInfo.variant.dpi,
		...userConfig,
	});

	try {
		const stat = await fs.stat(outDir);
		if (!stat.isDirectory()) {
			throw new Error(`[android-resource] ${outDir} exists but is not a directory`);
		}
		await fs.rm(outDir, { recursive: true });
	} catch (error) {
		if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
			throw error;
		}
	}

	await fs.mkdir(outDir, { recursive: true });
	await Promise.all([
		fs.writeFile(path.join(outDir, "index.scss"), result.scss),
		...result.slices.map((slice) => fs.writeFile(path.join(outDir, slice.name), slice.buffer)),
	]);

	console.log(
		`[android-resource] ninePatch: ${fileNameWithoutSuffix}.9.png → ${fileNameWithoutSuffix}/`,
	);
}

async function processVariantComposer(
	resourceName: string,
	dir: string,
	server: import("vite").ViteDevServer,
): Promise<void> {
	await generateVariantComposerComponent(dir, resourceName, path.join(dir, `${resourceName}`));
	console.log(`[android-resource] variantComposer: ${resourceName} → ${resourceName}/index.scss`);
}

// NOTE: 目前假设同一资源名下不会同时存在普通图片和 .9.png 文件。
// 如果未来出现这种情况，variantComposer 需要同时处理两种类型的变体。
function classifyFile(fileName: string): Array<NinePatchTask | VariantComposerTask | "skip"> {
	// boo@hdpi.9.png → ninePatch（生成物 boo@hdpi/ 会触发 variantComposer）
	// 不含 @ 的 .9.png 忽略
	if (fileName.endsWith(".9.png")) {
		const name = fileName.slice(0, -".9.png".length);
		if (!name.includes("@")) return [];
		return [{ type: "ninePatch", fileNameWithoutSuffix: name }];
	}

	// boo@hdpi.config.ts → ninePatch（生成物 boo@hdpi/ 会触发 variantComposer）
	// 不含 @ 的 .config.ts 目前无对应分支
	if (fileName.endsWith(".config.ts")) {
		const baseName = fileName.slice(0, -".config.ts".length);
		if (!baseName.includes("@")) return [];
		return [{ type: "ninePatch", fileNameWithoutSuffix: baseName }];
	}

	// foo@hdpi.png / foo@hdpi.webp / foo@hdpi.jpg → variantComposer
	// 不含 @ 的普通图片忽略
	const normalImageExtension = NORMAL_IMAGE_EXTENSIONS.find((extension) =>
		fileName.endsWith(extension),
	);
	if (normalImageExtension) {
		const name = fileName.slice(0, -normalImageExtension.length);
		if (!name.includes("@")) return [];
		const atIndex = name.indexOf("@");
		return [{ type: "variantComposer", resourceName: name.slice(0, atIndex) }];
	}

	// boo@hdpi/ → ninePatch 生成的文件夹 → variantComposer
	// NOTE: 这里没有显式判断是否为文件夹，而是依赖"含 @ 且不含 ."的文件名约定来识别。
	// 在当前资源目录约定下不会有不含扩展名的文件，所以暂时可行。
	if (fileName.includes("@") && !fileName.includes(".")) {
		const atIndex = fileName.indexOf("@");
		return [{ type: "variantComposer", resourceName: fileName.slice(0, atIndex) }];
	}

	// goo.scss → variantComposer 生成的文件，不需要处理
	if (fileName.endsWith(".scss")) {
		return ["skip"];
	}

	// 其他文件 → 返回空数组，归为 ignored
	return [];
}
