import fs from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { createRequire } from "node:module";
import path from "node:path";
import send from "send";
import type { Plugin, ResolvedConfig } from "vite";
import { archiveManifest } from "../archive-pages/manifest.ts";

const require = createRequire(import.meta.url);
const REPLAYWEBPAGE_PUBLIC_PATH = "/replay/";
const ARCHIVE_PATH = path.resolve(import.meta.dirname, "../archive-pages");

interface ReplayAsset {
	filePath: string;
	contentType: string;
	cacheControl: string;
	range?: boolean;
	outputName: string;
}

export function replayWebpageAssetsPlugin(): Plugin {
	const replayWebpageRoot = path.dirname(require.resolve("replaywebpage/index.html"));
	let resolvedConfig: ResolvedConfig | undefined;
	const replayAssets = {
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

	function getArchiveAsset(): ReplayAsset | undefined {
		if (resolvedConfig?.env.VITE_APP_BROWSER_ARCHIVE_SOURCE !== "local") {
			return undefined;
		}

		return {
			filePath: path.resolve(ARCHIVE_PATH, archiveManifest.fileName),
			contentType: "application/octet-stream",
			cacheControl: "public, max-age=31536000, immutable",
			range: true,
			outputName: `replay/archive/${archiveManifest.fileName}`,
		};
	}

	function getAssets(): Record<string, ReplayAsset> {
		const archiveAsset = getArchiveAsset();
		if (!archiveAsset) {
			return replayAssets;
		}
		return {
			...replayAssets,
			[`archive/${path.basename(archiveAsset.outputName)}`]: archiveAsset,
		};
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
		name: "@sos/app-browser:replaywebpage-assets",
		configResolved(config) {
			resolvedConfig = config;
		},
		configureServer(server) {
			server.middlewares.use((request, response, next) => {
				if (!request.url?.startsWith(REPLAYWEBPAGE_PUBLIC_PATH)) {
					next();
					return;
				}

				const requestPathname = new URL(request.url, "http://localhost").pathname;
				const assetName = requestPathname.slice(REPLAYWEBPAGE_PUBLIC_PATH.length) || "index.html";
				const asset = getAsset(assetName);
				if (!asset) {
					next();
					return;
				}

				sendAsset(request, response, asset);
			});
		},
		generateBundle() {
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
