import type { AndroidResourceConfig } from "@workspace-clis/vite-plugin-android-resource";

export default {
	ninePatch: {
		"stretchable.y": {
			ignore: true,
		},
	},
} satisfies AndroidResourceConfig;
