import path, { resolve } from "path";
import ninePatch from "@workspace-clis/nine-patch/vite";
import dts from "unplugin-dts/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig(({ command, mode }) => {
	const isDev = command === "serve" || mode === "development" || process.env.DEV === "true";

	return {
		plugins: [
			solid(),
			dts({ tsconfigPath: "./tsconfig.app.json" }),
			ninePatch(resolve(__dirname, "src/assets")),
		],
		resolve: {
			alias: {
				"@": path.resolve(__dirname, "src"),
			},
		},
		build: {
			lib: {
				entry: resolve(__dirname, "src/index.tsx"),
				formats: ["es"],
				fileName: "index",
			},
			rollupOptions: {
				external: ["solid-js", "@solidjs/router"],
			},
			minify: isDev ? false : "esbuild",
		},
	};
});
