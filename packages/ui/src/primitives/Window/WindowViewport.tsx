import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useWindowOverlayScopeContext } from "./WindowOverlayScopeContext.tsx";
import { useOptionalWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowViewportProps extends useRender.ComponentProps<"div"> {}

/** The bounded application viewport inside a window. */
export function WindowViewport(props: WindowViewportProps): JSX.Element {
	const overlayScope = useWindowOverlayScopeContext();
	const rootContext = useOptionalWindowRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "tabIndex"]);
	let viewportElement: HTMLElement | undefined;
	onCleanup(() => {
		if (overlayScope && overlayScope.viewportElement() === viewportElement) {
			overlayScope.setViewportElement(undefined);
		}
		if (rootContext && rootContext.viewportElement() === viewportElement) {
			rootContext.setViewportElement(undefined);
		}
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			viewportElement = element;
			overlayScope?.setViewportElement(element);
			rootContext?.setViewportElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: {
			...others,
			get tabIndex() {
				return local.tabIndex ?? -1;
			},
		},
	});
	return <>{element()}</>;
}

export namespace WindowViewport {
	export type Props = WindowViewportProps;
}
