import path from "path";
import androidResource from "@workspace-packages/android-resource/vite";
import type { Plugin } from "vite";

const SRC_PATH = path.resolve(import.meta.dirname, "..");

/**
 * Vite plugin for consuming `@workspace-packages/ui` as source code.
 *
 * - Resolves `@/` imports originating from files inside this package
 *   to the package's own `src/` directory.
 * - Sets up the `androidResource` plugin for this package's resources.
 */
export default function vitePresets(): Plugin[] {
	return [
		{
			name: "@workspace-packages/ui:alias",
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
