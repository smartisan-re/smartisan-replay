import type { Plugin } from "postcss";

export const scrollbarPlugin: Plugin = {
	postcssPlugin: "app-scrollbar",
	Declaration: {
		"scrollbar-width"(decl) {
			const rule = decl.parent;
			if (decl.value !== "none" || rule?.type !== "rule") return;

			const selector = rule.selectors.map((item) => `${item}::-webkit-scrollbar`).join(", ");
			rule.cloneAfter({ selector, nodes: [] }).append(decl.clone({ prop: "display" }));
		},
	},
};
