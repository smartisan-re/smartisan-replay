import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { observeWindowBoundary } from "./createWindowBoundary.ts";
import { useWindowManagerContext } from "./WindowManagerContext.tsx";

export interface WindowStageProps extends useRender.ComponentProps<"div"> {}

/** Renders the complete desktop boundary used by fullscreen windows. */
export function WindowStage(props: WindowStageProps): JSX.Element {
	const manager = useWindowManagerContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render"]);
	let stageElement: HTMLElement | undefined;
	let stopObserving: (() => void) | undefined;

	onCleanup(() => {
		stopObserving?.();
		if (manager.stageElement() === stageElement) manager.setStageElement(undefined);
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
			stageElement = element;
			manager.setStageElement(element);
			stopObserving = observeWindowBoundary(element, manager.setStageRect);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: {
			...others,
			"data-window-stage": "",
			get "data-window-fullscreen"() {
				return manager.hasFullscreenWindow() ? "" : undefined;
			},
		} as JSX.HTMLAttributes<HTMLDivElement>,
	});

	return <>{element()}</>;
}

export namespace WindowStage {
	export type Props = WindowStageProps;
}
