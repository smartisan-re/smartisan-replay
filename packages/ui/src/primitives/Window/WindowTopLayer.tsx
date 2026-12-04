import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowTopLayerProps extends Omit<useRender.ComponentProps<"div">, "children"> {}

/** Mount for content above the window body, sharing its layout and clipping ancestor. */
export function WindowTopLayer(props: WindowTopLayerProps): JSX.Element {
	const root = useWindowRootContext();
	const [local, others] = splitProps(props, ["ref", "render", "class"]);
	let element: HTMLElement | undefined;
	onCleanup(() => {
		if (root.topLayerElement() === element) root.setTopLayerElement(undefined);
	});
	return useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((node: HTMLDivElement) => {
			element = node;
			root.setTopLayerElement(node);
		}, local.ref),
		props: {
			...others,
			"data-window-top-layer": "",
		} as JSX.HTMLAttributes<HTMLDivElement>,
	})();
}

export namespace WindowTopLayer {
	export type Props = WindowTopLayerProps;
}
