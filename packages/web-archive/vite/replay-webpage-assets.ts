import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import send from "send";
import type { Plugin } from "vite";
import { archiveManifests } from "../src/manifest.ts";
import {
	bundleChanghuxiPatch,
	changhuxiPatchPath,
	archivePatchesDirectory,
} from "./replay-page-patches.ts";

const require = createRequire(import.meta.url);
const REPLAYWEBPAGE_PUBLIC_PATH = "/replay/";
const ARCHIVE_PATH = path.resolve(import.meta.dirname, "../archive");

interface ReplayAsset {
	filePath: string;
	contentType: string;
	cacheControl: string;
	range?: boolean;
	outputName: string;
}

export function replayWebpageAssetsPlugin(): Plugin {
	const replayWebpageRoot = path.dirname(require.resolve("replaywebpage/index.html"));
	let isUsingLocalArchives = false;
	const replayAssets = {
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
	} as const satisfies Record<string, ReplayAsset>;

	function getAssets(): Record<string, ReplayAsset> {
		if (!isUsingLocalArchives) {
			return replayAssets;
		}

		const assets: Record<string, ReplayAsset> = { ...replayAssets };
		for (const archive of archiveManifests) {
			assets[`archive/${archive.fileName}`] = {
				filePath: path.resolve(ARCHIVE_PATH, archive.fileName),
				contentType: "application/octet-stream",
				cacheControl: "public, max-age=31536000, immutable",
				range: true,
				outputName: `replay/archive/${archive.fileName}`,
			};
		}
		return assets;
	}

	function getAsset(assetName: string): ReplayAsset | undefined {
		return getAssets()[assetName];
	}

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
			isUsingLocalArchives = config.env.VITE_APP_BROWSER_ARCHIVE_SOURCE === "local";
		},
		configureServer(server) {
			server.middlewares.use(async (request, response, next) => {
				if (!request.url?.startsWith(REPLAYWEBPAGE_PUBLIC_PATH)) {
					next();
					return;
				}

				const requestPathname = new URL(request.url, "http://localhost").pathname;
				const assetName = requestPathname.slice(REPLAYWEBPAGE_PUBLIC_PATH.length) || "index.html";
				if (assetName === changhuxiPatchPath) {
					try {
						const source = await bundleChanghuxiPatch();
						response.setHeader("Content-Type", "text/javascript");
						response.setHeader("Cache-Control", "no-cache");
						response.end(source);
					} catch (error) {
						next(error);
					}
					return;
				}
				const asset = getAsset(assetName);
				if (!asset) {
					next();
					return;
				}

				sendAsset(request, response, asset);
			});
		},
		async generateBundle() {
			this.emitFile({
				type: "asset",
				fileName: `replay/${changhuxiPatchPath}`,
				source: await bundleChanghuxiPatch(),
			});
			for (const asset of Object.values(getAssets())) {
				this.emitFile({
					type: "asset",
					fileName: asset.outputName,
					source: fs.readFileSync(asset.filePath),
				});
			}
		},
	};
}
