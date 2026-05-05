import path from "path";
import { defineConfig } from "vite";

export default defineConfig({
	resolve: {
		alias: [
			{
				find: "@sos/utils-resource/nine-patch",
				replacement: path.resolve(__dirname, "./src/libs/nine-patch/index.ts"),
			},
			{
				find: /^@sos\/utils-resource\/styles\/(.+)$/,
				replacement: path.resolve(__dirname, "./src/styles/$1"),
			},
			{
				find: "@sos/utils-resource/vite",
				replacement: path.resolve(__dirname, "./src/vite/index.ts"),
			},
			{
				find: "@sos/utils-resource",
				replacement: path.resolve(__dirname, "./src/index.ts"),
			},
		],
	},
});
