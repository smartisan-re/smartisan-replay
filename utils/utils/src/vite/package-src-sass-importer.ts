import fs from "fs";
import path from "path";
import { fileURLToPath, pathToFileURL } from "url";
import type { Importer } from "sass-embedded";

const SASS_EXTENSIONS = [".scss", ".sass", ".css"];

function resolveSassFile(base: string): string | null {
	if (SASS_EXTENSIONS.some((ext) => base.endsWith(ext))) {
		return fs.existsSync(base) ? base : null;
	}

	for (const ext of SASS_EXTENSIONS) {
		if (fs.existsSync(base + ext)) return base + ext;
	}

	const dir = path.dirname(base);
	const name = path.basename(base);
	for (const ext of SASS_EXTENSIONS) {
		const partial = path.join(dir, `_${name}${ext}`);
		if (fs.existsSync(partial)) return partial;
	}

	for (const ext of SASS_EXTENSIONS) {
		const index = path.join(base, `index${ext}`);
		if (fs.existsSync(index)) return index;
	}

	return null;
}

export interface PackageSrcSassImporterOptions {
	/** Package name used as the source alias, e.g. `@sos/app-note`. */
	packageName: string;
	/** Absolute path to the package's `src/` directory. */
	srcPath: string;
}

export function packageSrcSassImporter({
	packageName,
	srcPath,
}: PackageSrcSassImporterOptions): Importer<"sync"> {
	const prefix = packageName + "/";

	return {
		canonicalize(url) {
			if (!url.startsWith(prefix)) return null;

			const resolved = path.resolve(srcPath, url.slice(prefix.length));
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
