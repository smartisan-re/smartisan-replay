import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import type { Importer } from "sass-embedded";

const SASS_EXTENSIONS = [".scss", ".sass", ".css"];

/**
 * Resolve a Sass file path by trying common extensions and partial prefixes.
 */
function resolveSassFile(base: string): string | null {
	// If it already has an extension, check directly
	if (SASS_EXTENSIONS.some((ext) => base.endsWith(ext))) {
		return fs.existsSync(base) ? base : null;
	}

	// Try adding extensions
	for (const ext of SASS_EXTENSIONS) {
		if (fs.existsSync(base + ext)) return base + ext;
	}

	// Try partial (underscore prefix)
	const dir = path.dirname(base);
	const name = path.basename(base);
	for (const ext of SASS_EXTENSIONS) {
		const partial = path.join(dir, `_${name}${ext}`);
		if (fs.existsSync(partial)) return partial;
	}

	// Try as directory with index file
	for (const ext of SASS_EXTENSIONS) {
		const index = path.join(base, `index${ext}`);
		if (fs.existsSync(index)) return index;
	}

	return null;
}

export interface SrcAliasSassImporterOptions {
	/**
	 * Absolute path to the package's `src/` directory. `@/` imports originating
	 * from files inside this directory will be resolved relative to it.
	 */
	srcPath: string;
}

/**
 * Creates a Sass `Importer` that resolves `@/` imports originating from files
 * inside the given `srcPath` to that directory.
 *
 * Uses the `Importer` interface (canonicalize + load) instead of
 * `FileImporter` so that relative `@use` from resolved files fall
 * through to Vite's internal importer, which handles CSS `url()` rebasing.
 */
export function srcAliasSassImporter({ srcPath }: SrcAliasSassImporterOptions): Importer<"sync"> {
	const prefix = srcPath + path.sep;
	return {
		canonicalize(url, context) {
			if (!url.startsWith("@/")) return null;

			const containingUrl = context.containingUrl;
			if (!containingUrl) return null;

			const containingPath = containingUrl.protocol === "file:" ? containingUrl.pathname : null;
			if (!containingPath?.startsWith(prefix)) return null;

			const resolved = path.resolve(srcPath, url.slice(2));
			const found = resolveSassFile(resolved);
			if (!found) return null;

			return pathToFileURL(found);
		},
		load(canonicalUrl) {
			const filePath = fileURLToPath(canonicalUrl);
			const ext = path.extname(filePath);
			return {
				contents: fs.readFileSync(filePath, "utf-8"),
				syntax: ext === ".sass" ? "indented" : ext === ".css" ? "css" : "scss",
				sourceMapUrl: canonicalUrl,
			};
		},
	};
}
