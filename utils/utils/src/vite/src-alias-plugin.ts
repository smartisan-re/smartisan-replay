import path from "path";
import type { Plugin } from "vite";

export interface SrcAliasPluginOptions {
	/**
	 * Plugin name, typically of the form `<pkg>:alias`.
	 */
	name: string;
	/**
	 * Absolute path to the package's `src/` directory. `@/` imports originating
	 * from files inside this directory will be resolved relative to it.
	 */
	srcPath: string;
}

/**
 * Creates a Vite plugin that resolves `@/` imports to a package's own `src/`
 * directory, but only when the importer itself lives inside that directory.
 *
 * This allows a workspace package consumed as source to keep using `@/` paths
 * without leaking its alias into consumer packages.
 */
export function srcAliasPlugin({ name, srcPath }: SrcAliasPluginOptions): Plugin {
	const prefix = srcPath + path.sep;
	return {
		name,
		resolveId: {
			order: "pre",
			async handler(source, importer, options) {
				if (!source.startsWith("@/") || !importer) return;
				if (!importer.startsWith(prefix)) return;

				const resolved = path.join(srcPath, source.slice(2));
				return this.resolve(resolved, importer, {
					...options,
					skipSelf: true,
				});
			},
		},
	};
}
