import type { FontConfig } from "@sos/utils-resource";

/** @source 6.8.0/system/fonts/Smartisan_Compact-Regular.otf */
export default {
	css: { fontFamily: "Smartisan Compact 680", fontWeight: "400", fontStyle: "normal" },
	subsets: [Array.from("上午下午周日一二三四五六", (character) => character.codePointAt(0)!)],
} satisfies FontConfig;
