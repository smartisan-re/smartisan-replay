import path from "node:path";
import { normalizePath, type Plugin } from "vite";

const ASSETS_MODULE_ID = "./icon-assets";
const RESOLVED_ASSETS_MODULE_ID = `\0${ASSETS_MODULE_ID}`;
const ASSETS_IMPORTER_DIRECTORY = `${normalizePath(
	path.resolve(import.meta.dirname, "../src/utils"),
)}/`;

interface ViteManifestEntry {
	file: string;
}

function parseIconManifest(source: string, sourceName: string) {
	const value: unknown = JSON.parse(source);
	if (typeof value !== "object" || value === null || Array.isArray(value)) {
		throw new TypeError(`Invalid icon build manifest: ${sourceName}`);
	}

	const assets: Record<string, string> = {};
	for (const [manifestKey, entryValue] of Object.entries(value)) {
		if (
			typeof entryValue !== "object" ||
			entryValue === null ||
			!("file" in entryValue) ||
			typeof entryValue.file !== "string"
		) {
			continue;
		}

		const entry = entryValue as unknown as ViteManifestEntry;
		const sourcePath = manifestKey.replace(/\\/g, "/");
		if (!sourcePath.startsWith("icons/") || !sourcePath.endsWith(".png")) continue;
		if (!entry.file.startsWith("objects/") || entry.file.includes("..")) {
			throw new TypeError(`Invalid icon object path in ${sourceName}: ${entry.file}`);
		}
		assets[sourcePath.slice("icons/".length)] = entry.file;
	}

	if (Object.keys(assets).length === 0) {
		throw new TypeError(`Icon build manifest contains no icon assets: ${sourceName}`);
	}
	return assets;
}

async function fetchIconManifest(baseUrl: string) {
	const manifestUrl = `${baseUrl}/manifest.json`;
	let response: Response;
	try {
		response = await fetch(manifestUrl, {
			headers: {
				Accept: "application/json",
				"Cache-Control": "no-cache",
			},
		});
	} catch (error) {
		throw new Error(`Failed to fetch icon build manifest: ${manifestUrl}`, { cause: error });
	}

	if (!response.ok) {
		throw new Error(
			`Failed to fetch icon build manifest: ${manifestUrl} (${response.status} ${response.statusText})`,
		);
	}

	return {
		source: await response.text(),
		sourceName: manifestUrl,
	};
}

export function iconAssetSourcePlugin(): Plugin {
	let sourceType: "local" | "r2" = "local";
	let r2BaseUrl = "";

	return {
		name: "@sos/app-app-store:icon-asset-source",
		enforce: "pre",
		configResolved(config) {
			const configuredSource = config.env.VITE_PACKAGES_ICONS_SOURCE || "local";
			if (configuredSource !== "local" && configuredSource !== "r2") {
				throw new TypeError(
					`VITE_PACKAGES_ICONS_SOURCE must be "local" or "r2", received ${JSON.stringify(configuredSource)}`,
				);
			}
			sourceType = configuredSource;
			r2BaseUrl = (config.env.VITE_PACKAGES_ICONS_R2_BASE_URL || "").replace(/\/+$/, "");
			if (sourceType === "r2" && r2BaseUrl.length === 0) {
				throw new TypeError(
					"VITE_PACKAGES_ICONS_R2_BASE_URL is required when VITE_PACKAGES_ICONS_SOURCE is r2",
				);
			}
		},
		resolveId(source, importer) {
			if (
				sourceType === "r2" &&
				source === ASSETS_MODULE_ID &&
				importer !== undefined &&
				normalizePath(importer).startsWith(ASSETS_IMPORTER_DIRECTORY)
			) {
				return RESOLVED_ASSETS_MODULE_ID;
			}
		},
		async load(id) {
			if (id !== RESOLVED_ASSETS_MODULE_ID) return;

			const manifest = await fetchIconManifest(r2BaseUrl);
			const assets = parseIconManifest(manifest.source, manifest.sourceName);
			return [
				`const assetPaths = ${JSON.stringify(assets)};`,
				`const baseUrl = ${JSON.stringify(r2BaseUrl)};`,
				"export function resolveIconUrl(logicalPath) {",
				"  const objectPath = assetPaths[logicalPath];",
				"  return objectPath === undefined ? undefined : `${baseUrl}/${objectPath}`;",
				"}",
			].join("\n");
		},
	};
}
