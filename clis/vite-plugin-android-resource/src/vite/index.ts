import path from "path";
import { Batcher } from "@tanstack/pacer";
import type { Plugin, ResolvedConfig } from "vite";
import { setModuleLoader } from "../utils/loadConfig.ts";
import { processFolderResource } from "../utils/processFolderResource.ts";
import { processNinePatch } from "../utils/processNinePatch.ts";

type ResourceTask =
	| { type: "file"; name: string; dir: string }
	| { type: "folder"; name: string; dir: string };

export default function androidResource(dirs: string[]): Plugin {
	let resolvedDirs: string[] = [];
	return {
		name: "android-resource",
		configResolved(config: ResolvedConfig) {
			resolvedDirs = dirs.map((dir) => resolveAlias(dir, config.resolve.alias));
		},
		configureServer(server) {
			// Node.js 原生 import() 无法加载 .ts 文件，需要借助 Vite 的 SSR 转换管线
			setModuleLoader((p) => server.ssrLoadModule(p));

			const batcher = new Batcher<ResourceTask>(
				(items) => {
					const unique = new Map<string, ResourceTask>();
					for (const item of items) {
						unique.set(`${item.type}:${item.dir}:${item.name}`, item);
					}
					for (const task of unique.values()) {
						if (task.type === "file") {
							const ninePatchPath = path.join(task.dir, `${task.name}.9.png`);
							processNinePatch(ninePatchPath, task.dir).catch((error) => {
								console.error(`[nine-patch] ${task.name}.9.png:`, error);
							});
						} else {
							processFolderResource(task.name, task.dir).catch((error) => {
								console.error(`[android-resource] ${task.name}/:`, error);
							});
						}
					}
				},
				{ wait: 500 },
			);

			server.watcher.add(resolvedDirs);
			server.watcher.on("all", (event, filePath) => {
				const dir = resolvedDirs.find((d) => filePath.startsWith(d + path.sep));
				if (!dir) return;
				if (event !== "add" && event !== "change") return;

				const rel = path.relative(dir, filePath);
				const segments = rel.split(path.sep);

				if (segments.length === 1) {
					const fileName = segments[0]!;
					let name: string | undefined;

					if (fileName.endsWith(".9.png")) {
						name = fileName.slice(0, -".9.png".length);
					} else if (fileName.endsWith(".config.ts")) {
						name = fileName.slice(0, -".config.ts".length);
					}

					if (name) {
						batcher.addItem({ type: "file", name, dir });
					}
				} else if (segments.length === 2) {
					const folderName = segments[0]!;
					if (folderName.endsWith(".9")) return;

					const fileName = segments[1]!;
					const isRelevant = fileName.endsWith(".png") || fileName === `${folderName}.config.ts`;

					if (isRelevant) {
						batcher.addItem({ type: "folder", name: folderName, dir });
					}
				}
			});
		},
	};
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
