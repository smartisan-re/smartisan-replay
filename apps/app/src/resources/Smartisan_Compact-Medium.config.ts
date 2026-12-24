import type { FontConfig } from "@sos/utils-resource";

export default {
	css: {
		fontFamily: "Smartisan Compact CNS",
		fontWeight: "500",
		fontStyle: "normal",
	},
	scanFiles: [
		"../../../../apps/**/src/**/!(*.test|*.spec).{ts,tsx}",
		"../../../../packages/ui/src/**/!(*.test|*.spec).{ts,tsx}",
	],
	subsetRemainChars: true,
} satisfies FontConfig;
