import type { FontConfig } from "@sos/utils-resource";

export default {
	css: {
		fontFamily: "Smartisan Compact CNT",
		fontWeight: "700",
		fontStyle: "normal",
	},
	subsets: [Array.from("0123456789%分", (character) => character.codePointAt(0)!)],
} satisfies FontConfig;
