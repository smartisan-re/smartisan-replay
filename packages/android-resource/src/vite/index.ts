import path from "path";
import { Batcher } from "@tanstack/pacer";
import type { Plugin, ResolvedConfig } from "vite";
import { generateNinePatchComponent } from "../libs/nine-patch/generator/index.ts";
import type { NinePatchConfig } from "../libs/nine-patch/types.ts";
import { setModuleLoader } from "../utils/loadConfig.ts";

type ResourceTask =
	| { type: "ninePatch"; name: string }
	| { type: "drawableComposer"; name: string };

export default function androidResource(dir: string): Plugin {
	let resolvedDir: string;

	return {
		name: "android-resource-next",

		configResolved(config: ResolvedConfig) {
			resolvedDir = resolveAlias(dir, config.resolve.alias);
		},

		configureServer(server) {
			setModuleLoader((p) => server.ssrLoadModule(p));

			const batcher = new Batcher<string>(
				(fileNames) => {
					const tasks = new Map<string, ResourceTask>();

					for (const fileName of fileNames) {
						const result = classifyFile(fileName);

						if (result === "skip") continue;

						if (result === "ignored") {
							console.log(`[android-resource] ignored: ${fileName}`);
							continue;
						}

						tasks.set(`${result.type}:${result.name}`, result);
					}

					for (const task of tasks.values()) {
						if (task.type === "ninePatch") {
							processNinePatch(task.name, resolvedDir, server).catch((error) => {
								console.error(`[android-resource] ninePatch ${task.name}:`, error);
							});
						} else {
							// TODO: drawableComposer 分支
							console.log(`[android-resource] drawableComposer: ${task.name}`);
						}
					}
				},
				{ wait: 500 },
			);

			server.watcher.add(resolvedDir);
			server.watcher.on("all", (event, filePath) => {
				if (!filePath.startsWith(resolvedDir + path.sep)) return;
				if (event !== "add" && event !== "change" && event !== "unlink") return;

				const rel = path.relative(resolvedDir, filePath);
				// 只监听第一层子文件
				if (rel.includes(path.sep)) return;

				batcher.addItem(rel);
			});
		},
	};
}

async function processNinePatch(
	name: string,
	dir: string,
	server: import("vite").ViteDevServer,
): Promise<void> {
	const ninePatchPath = path.join(dir, `${name}.9.png`);
	const configPath = path.join(dir, `${name}.config.ts`);
	const outDir = path.join(dir, `${name}.9`);

	let config: NinePatchConfig | undefined;
	try {
		const configModule = await server.ssrLoadModule(configPath);
		if (configModule.default != null) {
			if (typeof configModule.default !== "object" || Array.isArray(configModule.default)) {
				console.warn(
					`[android-resource] ${name}.config.ts: default export is not a valid NinePatchConfig object, ignoring`,
				);
			} else {
				config = configModule.default as NinePatchConfig;
			}
		}
	} catch {
		// config.ts doesn't exist or failed to load — proceed without config
	}

	await generateNinePatchComponent(ninePatchPath, outDir, config);
	console.log(`[android-resource] ninePatch: ${name}.9.png → ${name}.9/`);
}

function resolveAlias(dir: string, alias: ResolvedConfig["resolve"]["alias"]): string {
	for (const { find, replacement } of alias) {
		if (typeof find === "string") {
			if (dir === find || dir.startsWith(find + "/")) {
				return replacement + dir.slice(find.length);
			}
		} else if (find.test(dir)) {
			return dir.replace(find, replacement);
		}
	}
	return dir;
}

function classifyFile(fileName: string): ResourceTask | "skip" | "ignored" {
	// resource_a@variant.9.png → ninePatch
	if (fileName.endsWith(".9.png")) {
		return { type: "ninePatch", name: fileName.slice(0, -".9.png".length) };
	}

	if (fileName.endsWith(".config.ts")) {
		const baseName = fileName.slice(0, -".config.ts".length);
		// resource_a@variant.config.ts → ninePatch（与同名 .9.png 配对）
		// TODO: 后续应该判断 Config 文件里是否有某种特定类型的导出
		if (baseName.includes("@")) {
			return { type: "ninePatch", name: baseName };
		}
		// resource_b.config.ts → drawableComposer
		// TODO: 后续应该判断 Config 文件里是否有某种特定类型的导出
		return { type: "drawableComposer", name: baseName };
	}

	// resource_c@variant.png → 用户放置的普通图片，不需要处理
	if (fileName.endsWith(".png") && fileName.includes("@")) {
		return "skip";
	}

	// resource_d.module.scss → drawableComposer 生成的文件，不需要处理
	if (fileName.endsWith(".module.scss")) {
		return "skip";
	}

	return "ignored";
}
