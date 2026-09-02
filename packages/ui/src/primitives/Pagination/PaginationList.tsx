import { createEffect, createSignal, type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createPageStepGesture, type PageStepGestureAxis } from "./createPageStepGesture.ts";
import {
	PaginationListContext,
	type PaginationItemRegistration,
} from "./PaginationListContext.tsx";
import { usePaginationRootContext } from "./PaginationRootContext.tsx";

type PaginationListBaseProps = Omit<useRender.ComponentProps<"div">, "role">;

export interface PaginationListProps extends PaginationListBaseProps {
	/** Pointer distance, in CSS pixels, that requests one page step. */
	stepDistance: number;
	/** The pointer coordinate axis used to calculate relative page steps. */
	gestureAxis: PageStepGestureAxis;
	/**
	 * Called when pointer movement crosses one or more page-distance boundaries.
	 * Left and up produce negative steps; right and down produce positive steps.
	 */
	onPageStep?: (steps: number, event: PointerEvent) => void;
}

/** A page-choice group with pointer stepping and DOM-order keyboard navigation. */
export function PaginationList(props: PaginationListProps): JSX.Element {
	const context = usePaginationRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"aria-disabled",
		"data-disabled",
		"data-dragging",
		"stepDistance",
		"gestureAxis",
		"onPageStep",
		"onKeyDown",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onLostPointerCapture",
	]);
	const items: PaginationItemRegistration[] = [];
	const [itemsVersion, setItemsVersion] = createSignal(0);

	const registerItem = (item: PaginationItemRegistration) => {
		items.push(item);
		setItemsVersion((version) => version + 1);
		return () => {
			const index = items.indexOf(item);
			if (index === -1) return;
			items.splice(index, 1);
			setItemsVersion((version) => version + 1);
		};
	};

	const enabledItems = () => {
		itemsVersion();
		return items.filter((item) => !item.disabled()).sort(compareItemsByDomOrder);
	};

	const isTabStop = (item: PaginationItemRegistration) => {
		const enabled = enabledItems();
		const current = enabled.find((candidate) => candidate.value() === context.value());
		return (current ?? enabled[0]) === item;
	};

	const gesture = createPageStepGesture({
		stepDistance: () => local.stepDistance,
		gestureAxis: () => local.gestureAxis,
		onPageStep: (steps, event) => {
			if (context.disabled()) {
				gesture.cancelActive();
				return;
			}
			local.onPageStep?.(steps, event);
		},
	});

	createEffect(() => {
		const enabled = enabledItems();
		const current = enabled.find((item) => item.value() === context.value()) ?? enabled[0];
		const activeElement = current?.element.ownerDocument.activeElement;
		if (!current || current.element === activeElement) return;
		if (items.some((item) => item.element === activeElement)) current.element.focus();
	});

	const handlePointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (context.disabled() || event.isPrimary === false || event.button !== 0) return;
		gesture.start(event);
	};

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyDown)) return;
		if (context.disabled() || event.altKey || event.ctrlKey || event.metaKey) return;

		const enabled = enabledItems();
		const focusedIndex = enabled.findIndex((item) => item.element === event.target);
		if (focusedIndex === -1) return;

		let nextIndex: number;
		switch (event.key) {
			case "ArrowLeft":
			case "ArrowUp":
				nextIndex = (focusedIndex - 1 + enabled.length) % enabled.length;
				break;
			case "ArrowRight":
			case "ArrowDown":
				nextIndex = (focusedIndex + 1) % enabled.length;
				break;
			case "Home":
				nextIndex = 0;
				break;
			case "End":
				nextIndex = enabled.length - 1;
				break;
			default:
				return;
		}

		event.preventDefault();
		const nextItem = enabled[nextIndex];
		if (!nextItem) return;
		context.setValue(nextItem.value());
		if (nextItem.element.isConnected) nextItem.element.focus();
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove)) return;
		if (context.disabled()) {
			gesture.cancelActive();
			return;
		}
		gesture.move(event);
	};

	const handlePointerUp: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerUp);
		gesture.end(event);
	};

	const handlePointerCancel: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerCancel);
		gesture.cancel(event);
	};

	const handleLostPointerCapture: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onLostPointerCapture);
		gesture.cancel(event);
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return (
				<PaginationListContext.Provider
					value={{
						consumeClickSuppression: gesture.consumeClickSuppression,
						registerItem,
						isTabStop,
					}}
				>
					{local.children as JSX.Element}
				</PaginationListContext.Provider>
			);
		},
		props: mergeProps(others, {
			role: "radiogroup" as const,
			get style() {
				return mergeTouchActionStyle(local.style, local.gestureAxis);
			},
			get ["aria-disabled"]() {
				return context.disabled() || undefined;
			},
			get ["data-disabled"]() {
				return context.disabled() ? "" : undefined;
			},
			get ["data-dragging"]() {
				return gesture.dragging() ? "" : undefined;
			},
			onKeyDown: handleKeyDown,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerUp,
			onPointerCancel: handlePointerCancel,
			onLostPointerCapture: handleLostPointerCapture,
		}),
	});

	return <>{element()}</>;
}

function compareItemsByDomOrder(
	first: PaginationItemRegistration,
	second: PaginationItemRegistration,
): number {
	if (first.element === second.element) return 0;
	const position = first.element.compareDocumentPosition(second.element);
	if (position & 1) return 0;
	if (position & 4) return -1;
	if (position & 2) return 1;
	return 0;
}

function mergeTouchActionStyle(
	style: JSX.CSSProperties | string | undefined,
	axis: PageStepGestureAxis,
): JSX.CSSProperties | string {
	const touchAction = axis === "horizontal" ? "pan-y pinch-zoom" : "pan-x pinch-zoom";
	return typeof style === "string"
		? `touch-action:${touchAction};${style}`
		: { "touch-action": touchAction, ...style };
}

export namespace PaginationList {
	export type Props = PaginationListProps;
}
