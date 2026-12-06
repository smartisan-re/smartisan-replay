import { useRender } from "@sos/ui";
import { onCleanup, onMount, splitProps } from "solid-js";
import classes from "./index.module.scss";

export function EqualSidesLayoutRoot(props: useRender.ComponentProps<"div">) {
	const [local, others] = splitProps(props, ["render", "children"]);
	let root!: HTMLDivElement;

	onMount(() => {
		if (
			!CSS.supports(
				"(anchor-scope: --equal-sides-leading, --equal-sides-trailing) and (inset-inline: anchor-size(--equal-sides-leading inline))",
			)
		) {
			const leading = root.querySelector(`:scope > .${classes.leading}`)!;
			const trailing = root.querySelector(`:scope > .${classes.trailing}`)!;
			const center = root.querySelector<HTMLElement>(`:scope > .${classes.center}`)!;
			const widths = new Map<Element, number>();
			const observer = new ResizeObserver((entries) => {
				for (const entry of entries) {
					widths.set(entry.target, entry.borderBoxSize[0]!.inlineSize);
				}
				center.style.insetInline = `${Math.max(...widths.values())}px`;
			});

			observer.observe(leading, { box: "border-box" });
			observer.observe(trailing, { box: "border-box" });
			onCleanup(() => observer.disconnect());
		}
	});

	return useRender({
		get render() {
			return local.render ?? "div";
		},
		class: classes.root,
		ref: (element: HTMLDivElement) => (root = element),
		get children() {
			return local.children;
		},
		props: others,
	})();
}
