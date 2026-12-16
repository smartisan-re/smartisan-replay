import type { Plugin } from "postcss";

export const resolutionRangePlugin: Plugin = {
	postcssPlugin: "app-resolution-range",
	AtRule: {
		media(rule) {
			// Negate the whole query to keep the strict boundary without subtracting 0.001dpi.
			const match = /^\(\s*resolution\s*<\s*(\d+(?:\.\d+)?dpi)\s*\)$/i.exec(rule.params);
			if (match) rule.params = `not all and (min-resolution: ${match[1]})`;
		},
	},
};
