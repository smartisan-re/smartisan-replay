import fs from "fs/promises";
import path from "path";
import { startCase } from "es-toolkit";
import type { Plugin } from "vite";
import { generateNinePatchComponent } from "../libs/generator/index.ts";
import type { NinePatchConfig } from "../libs/types.ts";

export default function ninePatch(dir: string): Plugin {
	return {
		name: "nine-patch",
		configureServer(server) {
			server.watcher.add(dir);
			server.watcher.on("all", async (event, filePath) => {
				if (!filePath.startsWith(dir)) return;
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

						const configPath = filePath.replace(/\.9\.png$/, ".9.config.ts");
						let options: NinePatchConfig | undefined;
						try {
							const configModule = await import(configPath);
							options = configModule.default;
						} catch {}

						const { css, tsx, slices } = await generateNinePatchComponent(buffer, name, options);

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
