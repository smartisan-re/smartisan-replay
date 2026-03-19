import fs from "fs/promises";
import path from "path";
import type { Plugin } from "vite";
import { parseNinePatchImage } from "../libs/parser.ts";

export default function ninePatch(dir: string): Plugin {
	return {
		name: "nine-patch-watch",
		configureServer(server) {
			server.watcher.add(dir);
			server.watcher.on("all", async (event, filePath) => {
				if (!filePath.startsWith(dir)) return;
				const rel = path.relative(dir, filePath);
				if (event === "add" || event === "change") {
					try {
						const buffer = await fs.readFile(filePath);
						const { width, height, stretchableX, stretchableY } = await parseNinePatchImage(buffer);
						console.log(
							`[nine-patch] ${event}: ${rel} (${width}x${height})`,
							stretchableX,
							stretchableY,
						);
					} catch (error) {
						console.error(error);
						console.log(`[nine-patch] ${event}: ${rel}`);
					}
				} else {
					console.log(`[nine-patch] ${event}: ${rel}`);
				}
			});
		},
	};
}
