import path from "node:path";
import { build, type Rollup } from "vite";

export const archivePatchesDirectory = path.resolve(import.meta.dirname, "../archive-patches");
export const replayPagePatches = new Map([
	["patches/20190115.js", "20190115.js"],
	["patches/changhuxi.js", "changhuxi/index.js"],
	["patches/smartisan.js", "smartisan/index.js"],
	["patches/smartisan-campaigns.js", "smartisan/campaigns.js"],
	["patches/smartisan-os-1x.js", "smartisan/os-1x.js"],
	["patches/smartisan-piaoliang.js", "smartisan/piaoliang.js"],
]);

export async function bundleReplayPagePatch(entry: string): Promise<string> {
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
				input: path.join(archivePatchesDirectory, entry),
				output: { format: "iife", inlineDynamicImports: true },
			},
		},
	})) as Rollup.RollupOutput;
	return (result.output[0] as Rollup.OutputChunk).code;
}
