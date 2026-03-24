import type { AndroidResourceConfig } from "@workspace-utils/android-resource";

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
