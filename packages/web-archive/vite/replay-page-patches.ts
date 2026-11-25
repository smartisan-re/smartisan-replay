import path from "node:path";
import { build, type Rollup } from "vite";

export const archivePatchesDirectory = path.resolve(import.meta.dirname, "../archive-patches");
export const changhuxiPatchPath = "patches/changhuxi.js";

export async function bundleChanghuxiPatch(): Promise<string> {
	// Replay injects a classic, parser-blocking script before the archived scripts.
	// Bundle the handwritten modules into one IIFE so their hooks are installed in time.
	const result = (await build({
		configFile: false,
		envFile: false,
		publicDir: false,
		logLevel: "silent",
		build: {
			write: false,
			minify: false,
			target: "es2022",
			rollupOptions: {
				input: path.join(archivePatchesDirectory, "changhuxi/index.js"),
				output: { format: "iife", inlineDynamicImports: true },
			},
		},
	})) as Rollup.RollupOutput;
	return (result.output[0] as Rollup.OutputChunk).code;
}
