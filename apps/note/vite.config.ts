import path, { resolve } from "path";
import { androidResource } from "@workspace-clis/vite-plugin-android-resource";
import dts from "unplugin-dts/vite";
import { defineConfig } from "vite";
import solid from "vite-plugin-solid";

export default defineConfig(({ command, mode }) => {
	const isDev = command === "serve" || mode === "development" || process.env.DEV === "true";

	return {
		plugins: [
			solid(),
			dts({ tsconfigPath: "./tsconfig.app.json" }),
			androidResource(["@/resources"]),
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
