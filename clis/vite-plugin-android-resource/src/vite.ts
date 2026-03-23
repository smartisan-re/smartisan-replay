import fs from "fs/promises";
import path from "path";
import { generateNinePatchComponent, type NinePatchConfig } from "@workspace-clis/nine-patch";
import { startCase } from "es-toolkit";
import type { Plugin, ResolvedConfig } from "vite";
import type { AndroidResourceConfig } from "./types";

export default function androidResource(dirs: string[]): Plugin {
	let resolvedDirs: string[] = [];
	return {
		name: "android-resource",
		configResolved(config: ResolvedConfig) {
			resolvedDirs = dirs.map((dir) => resolveAlias(dir, config.resolve.alias));
		},
		configureServer(server) {
			server.watcher.add(resolvedDirs);
			server.watcher.on("all", async (event, filePath) => {
				const dir = resolvedDirs.find((d) => filePath.startsWith(d + path.sep));
				if (!dir) return;
				if (!filePath.endsWith(".9.png")) return;

				const rel = path.relative(dir, filePath);

				if (event === "add" || event === "change") {
					try {
						const buffer = await fs.readFile(filePath);
						const name =
							"Np" +
							startCase(path.basename(filePath, ".9.png").replace(/[^a-zA-Z0-9]/g, "_")).replaceAll(
								" ",
								"",
							);

						const configPath = filePath.replace(/\.9\.png$/, ".config.ts");
						let options: AndroidResourceConfig | undefined;
						try {
							const configModule = await import(configPath);
							options = configModule.default;
						} catch {}

						const { css, tsx, slices } = await generateNinePatchComponent(
							buffer,
							name,
							options?.ninePatch,
						);

						const outDir = filePath.replace(/\.png$/, "");
						await fs.mkdir(outDir, { recursive: true });

						await Promise.all([
							fs.writeFile(path.join(outDir, "index.module.css"), css),
							fs.writeFile(path.join(outDir, "index.tsx"), tsx),
							...slices.map((slice) => fs.writeFile(path.join(outDir, slice.name), slice.buffer)),
						]);

						console.log(`[nine-patch] ${event}: ${rel} → ${path.relative(dir, outDir)}/`);
					} catch (error) {
						console.error(`[nine-patch] ${rel}:`, error);
					}
				} else {
					console.log(`[nine-patch] ${event}: ${rel}`);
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
