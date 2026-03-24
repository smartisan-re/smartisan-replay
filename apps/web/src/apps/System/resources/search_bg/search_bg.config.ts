import type { AndroidResourceConfig } from "@workspace-utils/android-resource";

export default {
	stateSuffix: {
		normal: "_n",
		pressed: "_p",
		focused: "_p",
		hovered: "_hover",
	},
	ninePatch: {
		"stretchable.y": {
			ignore: true,
		},
	},
} satisfies AndroidResourceConfig;
