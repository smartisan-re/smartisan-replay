import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import send from "send";
import type { Plugin } from "vite";
import { archiveManifests } from "../src/manifest.ts";
import {
	archivePatchesDirectory,
	bundleReplayPagePatch,
	replayPagePatches,
} from "./replay-page-patches.ts";

const require = createRequire(import.meta.url);
const REPLAYWEBPAGE_PUBLIC_PATH = "/replay/";
const ARCHIVE_PATH = path.resolve(import.meta.dirname, "../web-archives");

interface ReplayAsset {
	filePath: string;
	contentType: string;
	cacheControl: string;
	range?: boolean;
	outputName: string;
}

export function replayWebpageAssetsPlugin(): Plugin {
	const replayWebpageRoot = path.dirname(require.resolve("replaywebpage/index.html"));
	const archiveAssets = new Map<string, ReplayAsset>();
	const replayAssets: Record<string, ReplayAsset> = {
		"patches/navigation.js": {
			filePath: path.join(archivePatchesDirectory, "navigation.js"),
			contentType: "text/javascript",
			cacheControl: "no-cache",
			outputName: "replay/patches/navigation.js",
		},
		"patches/console.js": {
			filePath: path.join(archivePatchesDirectory, "console.js"),
			contentType: "text/javascript",
			cacheControl: "no-cache",
			outputName: "replay/patches/console.js",
		},
		"index.html": {
			filePath: path.join(replayWebpageRoot, "index.html"),
			contentType: "text/html",
			cacheControl: "no-cache",
			outputName: "replay/index.html",
		},
		"ui.js": {
			filePath: path.join(replayWebpageRoot, "ui.js"),
			contentType: "text/javascript",
			cacheControl: "no-cache",
			outputName: "replay/ui.js",
		},
		"sw.js": {
			filePath: path.join(replayWebpageRoot, "sw.js"),
			contentType: "text/javascript",
			cacheControl: "no-cache",
			outputName: "replay/sw.js",
		},
	};

	function sendAsset(request: IncomingMessage, response: ServerResponse, asset: ReplayAsset) {
		send(request, path.basename(asset.filePath), {
			acceptRanges: "range" in asset,
			cacheControl: false,
			root: path.dirname(asset.filePath),
		})
			.on("headers", (response) => {
				response.setHeader("Content-Type", asset.contentType);
				response.setHeader("Cache-Control", asset.cacheControl);
			})
			.on("error", (error) => {
				if (response.headersSent) {
					response.destroy(error);
					return;
				}
				response.statusCode = error.status ?? 500;
				response.end(error.message);
			})
			.pipe(response);
	}

	return {
		name: "@sos/web-archive:replaywebpage-assets",
		configResolved(config) {
			if (config.env.VITE_APP_BROWSER_ARCHIVE_SOURCE !== "local") {
				return;
			}
			for (const { fileName } of archiveManifests) {
				const assetName = `web-archives/${fileName}`;
				archiveAssets.set(assetName, {
					filePath: path.join(ARCHIVE_PATH, fileName),
					contentType: "application/octet-stream",
					cacheControl: "public, max-age=31536000, immutable",
					range: true,
					outputName: `replay/${assetName}`,
				});
			}
		},
		configureServer(server) {
			server.middlewares.use(async (request, response, next) => {
				if (!request.url?.startsWith(REPLAYWEBPAGE_PUBLIC_PATH)) {
					next();
					return;
				}

				const requestPathname = new URL(request.url, "http://localhost").pathname;
				const assetName = requestPathname.slice(REPLAYWEBPAGE_PUBLIC_PATH.length) || "index.html";
				const patch = replayPagePatches.get(assetName);
				if (patch) {
					try {
						const source = await bundleReplayPagePatch(patch);
						response.setHeader("Content-Type", "text/javascript");
						response.setHeader("Cache-Control", "no-cache");
						response.end(source);
					} catch (error) {
						next(error);
					}
					return;
				}
				const asset = replayAssets[assetName] ?? archiveAssets.get(assetName);
				if (!asset) {
					// Vite's SPA fallback returns index.html with 200, which ReplayWeb.page
					// persists as an empty archive index even after the file becomes available.
					if (assetName.startsWith("web-archives/")) {
						response.statusCode = 404;
						response.end();
						return;
					}
					next();
					return;
				}

				sendAsset(request, response, asset);
			});
		},
		async generateBundle() {
			for (const [name, entry] of replayPagePatches) {
				this.emitFile({
					type: "asset",
					fileName: `replay/${name}`,
					source: await bundleReplayPagePatch(entry),
				});
			}
			for (const asset of Object.values(replayAssets)) {
				this.emitFile({
					type: "asset",
					fileName: asset.outputName,
					source: fs.readFileSync(asset.filePath),
				});
			}
		},
		async writeBundle({ dir }) {
			// WACZ files can exceed Node's single-read limit. Copy them outside the bundle.
			for (const asset of archiveAssets.values()) {
				const outputPath = path.join(dir!, asset.outputName);
				await fs.promises.mkdir(path.dirname(outputPath), { recursive: true });
				await fs.promises.copyFile(asset.filePath, outputPath);
			}
		},
	};
}
