import path from "path";
import androidResource from "@sos/utils-resource/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "../src");

/**
 * Vite plugin for consuming `@sos/app-tnt` as source code.
 *
 * - Resolves `@/` imports originating from files inside this package
 *   to the package's own `src/` directory.
 * - Sets up the `androidResource` plugin for this package's resources.
 */
export function vitePresets(): Plugin[] {
	return [
		{
			name: "@sos/app-tnt:alias",
			resolveId: {
				order: "pre",
				async handler(source, importer, options) {
					if (!source.startsWith("@/") || !importer) return;
					if (!importer.startsWith(SRC_PATH + "/")) return;

					const resolved = path.join(SRC_PATH, source.slice(2));
					return this.resolve(resolved, importer, {
						...options,
						skipSelf: true,
					});
				},
			},
		},
		androidResource(path.resolve(SRC_PATH, "resources")),
	];
}
