import path from "path";
import type { Plugin } from "vite";

export interface PackageSrcAliasPluginOptions {
	/** Plugin name, typically of the form `<pkg>:package-alias`. */
	name: string;
	/** Package name used as the source alias, e.g. `@sos/app-note`. */
	packageName: string;
	/** Absolute path to the package's `src/` directory. */
	srcPath: string;
	/** Entry file under `srcPath` for exact package imports. */
	entry?: string;
}

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function packageSrcAliasPlugin({
	name,
	packageName,
	srcPath,
	entry = "index.tsx",
}: PackageSrcAliasPluginOptions): Plugin {
	return {
		name,
		config() {
			return {
				resolve: {
					alias: [
						{
							find: new RegExp(`^${escapeRegExp(packageName)}/(.+)$`),
							replacement: path.join(srcPath, "$1"),
						},
						{
							find: packageName,
							replacement: path.join(srcPath, entry),
						},
					],
				},
			};
		},
	};
}
