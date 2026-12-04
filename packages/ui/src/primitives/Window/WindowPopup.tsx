import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPopupProps extends useRender.ComponentProps<"div"> {}

/** The focusable root element of a window. */
export function WindowPopup(props: WindowPopupProps): JSX.Element {
	const context = useWindowRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"tabIndex",
		"onPointerDown",
		"onFocusIn",
	]);

	const handlePointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (event.composedPath().some((target) => context.activationExclusions.has(target))) {
			// Close and minimize behave like native window controls: pointer use must
			// neither activate their window nor take focus from the active window.
			event.preventDefault();
			return;
		}
		context.requestActivation();
	};

	const handleFocusIn: JSX.EventHandler<HTMLDivElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocusIn)) return;
		if (event.composedPath().some((target) => context.activationExclusions.has(target))) return;
		if (event.target instanceof HTMLElement && context.overlayScope()?.contains(event.target)) {
			context.setLastContentFocusElement(event.target);
		}
		context.requestActivation();
	};

	let popupElement: HTMLElement | undefined;
	onCleanup(() => {
		if (context.popupElement() === popupElement) context.setPopupElement(undefined);
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			popupElement = element;
			context.setPopupElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get tabIndex() {
				return local.tabIndex ?? -1;
			},
			get "data-active"() {
				return context.active() ? "" : undefined;
			},
			get "data-placement"() {
				return context.placement();
			},
			get "data-visibility"() {
				return context.visibility();
			},
			get "data-presentation"() {
				return context.presentation();
			},
			get "data-transitioning"() {
				return context.transitioningAxes().size > 0 ? "" : undefined;
			},
			get "data-placement-transitioning"() {
				return context.transitioningAxes().has("placement") ? "" : undefined;
			},
			get "data-visibility-transitioning"() {
				return context.transitioningAxes().has("visibility") ? "" : undefined;
			},
			get "data-presentation-transitioning"() {
				return context.transitioningAxes().has("presentation") ? "" : undefined;
			},
			onPointerDown: handlePointerDown,
			onFocusIn: handleFocusIn,
		}),
	});

	return <>{element()}</>;
}

export namespace WindowPopup {
	export type Props = WindowPopupProps;
}
