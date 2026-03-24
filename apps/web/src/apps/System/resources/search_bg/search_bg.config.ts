import type { AndroidResourceConfig } from "@workspace-clis/android-resource";

export default {
	ninePatch: {
		"stretchable.y": {
			ignore: true,
		},
	},
	stateSuffix: {
		normal: "_n",
		pressed: "_p",
		hovered: "_hover",
	},
} satisfies AndroidResourceConfig;
