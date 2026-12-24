import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { observeWindowBoundary } from "./createWindowBoundary.ts";
import { useWindowManagerContext } from "./WindowManagerContext.tsx";

export interface WindowWorkAreaProps extends useRender.ComponentProps<"div"> {}

/** Renders and registers the usable desktop boundary filled by maximized windows. */
export function WindowWorkArea(props: WindowWorkAreaProps): JSX.Element {
	const manager = useWindowManagerContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render"]);
	let workAreaElement: HTMLElement | undefined;
	let stopObserving: (() => void) | undefined;

	onCleanup(() => {
		stopObserving?.();
		if (manager.workAreaElement() === workAreaElement) manager.setWorkAreaElement(undefined);
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			stopObserving?.();
			workAreaElement = element;
			manager.setWorkAreaElement(element);
			stopObserving = observeWindowBoundary(element, manager.setWorkAreaRect);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: {
			...others,
			"data-window-work-area": "",
			get "data-window-has-fullscreen"() {
				return manager.hasFullscreenWindow() ? "" : undefined;
			},
		} as JSX.HTMLAttributes<HTMLDivElement>,
	});

	return <>{element()}</>;
}

export namespace WindowWorkArea {
	export type Props = WindowWorkAreaProps;
}
