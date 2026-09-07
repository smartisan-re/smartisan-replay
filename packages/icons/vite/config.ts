import path from "path";
import { defineConfig } from "vite";

const packageRoot = path.resolve(import.meta.dirname, "..");

export default defineConfig({
	root: packageRoot,
	publicDir: false,
	logLevel: "warn",
	build: {
		outDir: "dist",
		emptyOutDir: true,
		copyPublicDir: false,
		assetsInlineLimit: 0,
		manifest: "manifest.json",
		rollupOptions: {
			input: path.resolve(import.meta.dirname, "entry.ts"),
			output: {
				assetFileNames: "objects/[hash][extname]",
				entryFileNames: "_build/[name]-[hash].js",
			},
		},
	},
});
