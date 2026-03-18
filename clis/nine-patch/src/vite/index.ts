import path from "path";
import type { Plugin } from "vite";
import { parseNinePatchImage } from "../libs/index.ts";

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
						const { width, height } = await parseNinePatchImage(filePath);
						console.log(`[nine-patch] ${event}: ${rel} (${width}x${height})`);
					} catch {
						console.log(`[nine-patch] ${event}: ${rel}`);
					}
				} else {
					console.log(`[nine-patch] ${event}: ${rel}`);
				}
			});
		},
	};
}
