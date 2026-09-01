// Swipe and touch-scroll behavior adapted from Base UI v1.7.0 DrawerViewport.
// See LICENSE.base-ui.txt in this directory.
import { mergeRefs } from "@solid-primitives/refs";
import { createEffect, createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useDialogRootContext } from "../Dialog/DialogRootContext.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import {
	createSwipeDismiss,
	getSwipeDisplacement,
	getThreshold,
	type SwipeReleaseDetails,
} from "./createSwipeDismiss.ts";
import { useDrawerProviderContext } from "./DrawerProviderContext.tsx";
import { useDrawerRootContext } from "./DrawerRootContext.tsx";
import { getElementAtPoint } from "./getElementAtPoint.ts";
import { findScrollableTouchTarget, hasScrollableAncestor, type ScrollAxis } from "./scrollable.ts";

const SWIPE_IGNORE_SELECTOR = "[data-base-ui-swipe-ignore]";
const DRAWER_CONTENT_SELECTOR = "[data-drawer-content]";
const INTERACTIVE_SELECTOR = 'button,a,input,select,textarea,label,[role="button"]';
const FAST_SWIPE_VELOCITY = 0.5;
const AXIS_LOCK_SLOP = 6;
const AXIS_LOCK_BIAS = 2;
const MIN_RELEASE_VELOCITY = 0.2;
const MAX_RELEASE_VELOCITY = 4;
const MIN_RELEASE_DURATION = 80;
const MAX_RELEASE_DURATION = 360;
const MIN_RELEASE_STRENGTH = 0.1;

interface TouchScrollState {
	startX: number;
	startY: number;
	lastX: number;
	lastY: number;
	scrollTarget: HTMLElement | null;
	hasCrossAxisScrollableContent: boolean;
	allowSwipe: boolean | null;
	preserveNativeCrossAxisScroll: boolean;
	drawerAxisAttributed: boolean;
}

export interface DrawerViewportProps extends useRender.ComponentProps<"div"> {}

/** A positioning and scrolling container that owns drawer swipe handling. */
export function DrawerViewport(props: DrawerViewportProps): JSX.Element {
	const drawer = useDrawerRootContext();
	const dialog = useDialogRootContext();
	const provider = useDrawerProviderContext();
	const [viewportElement, setViewportElement] = createSignal<HTMLElement>();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onTouchStart",
		"onTouchMove",
		"onTouchEnd",
		"onTouchCancel",
	]);

	let touchState: TouchScrollState | null = null;
	let ignoreTouchSwipe = false;
	let lastPointerType = "";
	let ignoreNextTouchStartFromPen = false;
	let swipeMovementX = "0px";
	let swipeMovementY = "0px";
	let swipeProgress = "0";
	let swipeStrength = "1";

	drawer.setSwipeVisualStateGetter(() => ({
		movementX: swipeMovementX,
		movementY: swipeMovementY,
		progress: swipeProgress,
		strength: swipeStrength,
	}));

	function popup(): HTMLElement | undefined {
		return dialog.popupElement();
	}

	function backdrop(): HTMLElement | undefined {
		return dialog.backdropElement();
	}

	function isTouchLike(event: PointerEvent | TouchEvent): boolean {
		return "touches" in event || event.pointerType === "touch";
	}

	function elementAtPoint(point: { x: number; y: number }): Element | null {
		const popupElement = popup();
		return popupElement ? getElementAtPoint(popupElement.getRootNode(), point.x, point.y) : null;
	}

	function canStart(point: { x: number; y: number }, event: PointerEvent | TouchEvent): boolean {
		const popupElement = popup();
		if (!popupElement) return false;
		const target = elementAtPoint(point);
		if (!target || !popupElement.contains(target)) return false;

		const touchLike = isTouchLike(event);
		if (touchLike && shouldIgnoreSwipeForTextSelection(popupElement.ownerDocument, popupElement)) {
			return false;
		}
		return true;
	}

	function setSwipingAttribute(swiping: boolean): void {
		popup()?.toggleAttribute("data-swiping", swiping);
		backdrop()?.toggleAttribute("data-swiping", swiping);
	}

	function setSwipeDismissed(dismissed: boolean): void {
		popup()?.toggleAttribute("data-swipe-dismiss", dismissed);
		backdrop()?.toggleAttribute("data-swipe-dismiss", dismissed);
	}

	function setSwipeProgress(progress: number): void {
		const resolvedProgress = progress > 0 ? progress : 0;
		swipeProgress = resolvedProgress > 0 ? `${resolvedProgress}` : "0";
		provider?.visualState.set({
			swipeProgress: resolvedProgress,
			frontmostHeight: resolvedProgress > 0 ? drawer.popupHeight() : 0,
		});
		const backdropElement = backdrop();
		backdropElement?.style.setProperty("--drawer-swipe-progress", swipeProgress);
		if (resolvedProgress > 0 && drawer.popupHeight() > 0) {
			backdropElement?.style.setProperty("--drawer-height", `${drawer.popupHeight()}px`);
		} else {
			backdropElement?.style.removeProperty("--drawer-height");
		}
	}

	function clearReleaseState(): void {
		setSwipeDismissed(false);
		const popupElement = popup();
		popupElement?.removeAttribute("data-ending-style");
		swipeStrength = "1";
		popupElement?.style.setProperty("--drawer-swipe-strength", "1");
		backdrop()?.style.setProperty("--drawer-swipe-strength", "1");
	}

	function resolveReleaseStrength(details: SwipeReleaseDetails): number {
		const popupElement = popup();
		if (!popupElement || !details.direction) return 1;
		const direction = details.direction;
		const size =
			direction === "left" || direction === "right"
				? popupElement.offsetWidth
				: popupElement.offsetHeight;
		const translated = getSwipeDisplacement(direction, details.deltaX, details.deltaY);
		const remaining = Math.max(0, size - translated);
		const releaseVelocity = getSwipeDisplacement(
			direction,
			details.releaseVelocityX,
			details.releaseVelocityY,
		);
		const averageVelocity = getSwipeDisplacement(direction, details.velocityX, details.velocityY);
		const velocity = Math.abs(releaseVelocity) > 0 ? releaseVelocity : averageVelocity;
		if (remaining <= 0 || velocity <= MIN_RELEASE_VELOCITY) return 1;
		const clampedVelocity = Math.min(
			MAX_RELEASE_VELOCITY,
			Math.max(MIN_RELEASE_VELOCITY, velocity),
		);
		const duration = Math.min(
			MAX_RELEASE_DURATION,
			Math.max(MIN_RELEASE_DURATION, remaining / clampedVelocity),
		);
		const normalized =
			(duration - MIN_RELEASE_DURATION) / (MAX_RELEASE_DURATION - MIN_RELEASE_DURATION);
		return MIN_RELEASE_STRENGTH + normalized * (1 - MIN_RELEASE_STRENGTH);
	}

	const swipe = createSwipeDismiss({
		enabled: () => dialog.open() && dialog.present(),
		direction: drawer.swipeDirection,
		element: popup,
		canStart,
		shouldIgnoreTarget(point, event) {
			if (isTouchLike(event)) return false;
			const target = elementAtPoint(point);
			if (!target) return false;
			if (target.closest(INTERACTIVE_SELECTOR)) return true;
			const popupElement = popup();
			if (!popupElement) return false;
			const direction = drawer.swipeDirection();
			const axis: ScrollAxis =
				direction === "left" || direction === "right" ? "horizontal" : "vertical";
			return hasScrollableAncestor(target, popupElement, [axis]);
		},
		onSwipeStart(event) {
			if (isTouchLike(event)) return;
			const popupElement = popup();
			const selection = popupElement?.ownerDocument.getSelection?.();
			if (!popupElement || !selection || selection.isCollapsed) return;
			const anchor =
				selection.anchorNode instanceof Element
					? selection.anchorNode
					: selection.anchorNode?.parentElement;
			const focus =
				selection.focusNode instanceof Element
					? selection.focusNode
					: selection.focusNode?.parentElement;
			if (containsNode(popupElement, anchor) || containsNode(popupElement, focus)) {
				selection.removeAllRanges();
			}
		},
		onSwipingChange: setSwipingAttribute,
		onProgress(progress, details) {
			swipeMovementX = `${details.deltaX}px`;
			swipeMovementY = `${details.deltaY}px`;
			setSwipeProgress(progress);
		},
		onRelease(details) {
			const direction = details.direction;
			const popupElement = popup();
			if (!direction || !popupElement) {
				clearReleaseState();
				return false;
			}
			const directionalDelta = getSwipeDisplacement(direction, details.deltaX, details.deltaY);
			if (directionalDelta <= 0) {
				clearReleaseState();
				return false;
			}
			const velocity = getSwipeDisplacement(direction, details.velocityX, details.velocityY);
			const shouldClose =
				velocity >= FAST_SWIPE_VELOCITY || directionalDelta > getThreshold(popupElement, direction);
			if (!shouldClose) {
				clearReleaseState();
				return false;
			}

			setSwipeDismissed(true);
			popupElement.setAttribute("data-ending-style", "");
			const strength = resolveReleaseStrength(details);
			swipeStrength = `${strength}`;
			popupElement.style.setProperty("--drawer-swipe-strength", swipeStrength);
			backdrop()?.style.setProperty("--drawer-swipe-strength", swipeStrength);
			return true;
		},
		onDismiss() {
			setSwipeProgress(0);
			dialog.setOpen(false, { restoreFocus: true });
		},
	});

	createEffect(() => {
		if (dialog.open()) {
			swipe.reset();
			clearReleaseState();
		}
	});

	createEffect(() => {
		const element = viewportElement();
		if (!element) return;
		const resolvedElement: HTMLElement = element;
		const doc = resolvedElement.ownerDocument;

		function handleNativeTouchMove(event: TouchEvent): void {
			if (ignoreTouchSwipe || event.touches.length === 2) return;
			const state = touchState;
			const touch = event.touches[0];
			if (!state || !touch || !dialog.open() || !dialog.present()) return;
			if (shouldIgnoreSwipeForTextSelection(doc, resolvedElement)) return;

			const vertical = drawer.swipeDirection() === "up" || drawer.swipeDirection() === "down";
			if (shouldYieldTouchMove(state, event, touch, vertical)) {
				updateTouchPosition(state, touch);
				return;
			}

			const axis: ScrollAxis = vertical ? "vertical" : "horizontal";
			const axisDelta = vertical ? touch.clientY - state.lastY : touch.clientX - state.lastX;
			const scrollTarget = state.scrollTarget;

			if (!scrollTarget || scrollTarget === doc.documentElement || scrollTarget === doc.body) {
				if (event.cancelable) event.preventDefault();
				event.stopPropagation();
				if (!swipe.isActive() && swipe.isPending()) swipe.activatePending(event, false);
				swipe.move(event);
				updateTouchPosition(state, touch);
				return;
			}

			if (!hasScrollableContentOnAxis(scrollTarget, axis)) {
				if (event.cancelable) event.preventDefault();
				event.stopPropagation();
				updateTouchPosition(state, touch);
				return;
			}

			if (axisDelta !== 0) {
				const canSwipe = canSwipeFromScrollEdge(
					scrollTarget,
					axis,
					drawer.swipeDirection(),
					axisDelta,
				);
				if (state.allowSwipe !== true) {
					if (event.cancelable && canSwipe) {
						state.allowSwipe = true;
						event.preventDefault();
					} else {
						state.allowSwipe = false;
					}
				} else if (event.cancelable) {
					event.preventDefault();
				}
			}

			if (state.allowSwipe === true) {
				event.stopPropagation();
				if (!swipe.isActive() && swipe.isPending()) swipe.activatePending(event, true);
				swipe.move(event);
			}
			updateTouchPosition(state, touch);
		}

		doc.addEventListener("touchmove", handleNativeTouchMove, { capture: true, passive: false });
		onCleanup(() => {
			doc.removeEventListener("touchmove", handleNativeTouchMove, { capture: true });
		});
	});

	onCleanup(() => {
		drawer.setSwipeVisualStateGetter(undefined);
		provider?.visualState.set({ swipeProgress: 0, frontmostHeight: 0 });
		setSwipingAttribute(false);
		setSwipeProgress(0);
	});

	function resetTouchTracking(): void {
		touchState = null;
		ignoreTouchSwipe = false;
		lastPointerType = "";
		ignoreNextTouchStartFromPen = false;
	}

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => setViewportElement(element), local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			{
				role: "presentation" as const,
				get style(): JSX.CSSProperties | string | undefined {
					if (dialog.open()) return local.style;
					if (typeof local.style === "string") return `${local.style};pointer-events:none`;
					return { ...local.style, "pointer-events": "none" };
				},
				onPointerDown(event: PointerEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onPointerDown)) return;
					lastPointerType = event.pointerType;
					ignoreNextTouchStartFromPen = event.pointerType === "pen";
					if (!dialog.open() || !dialog.present()) return;
					const hitTarget = elementAtPoint({ x: event.clientX, y: event.clientY });
					if (
						hitTarget?.closest(SWIPE_IGNORE_SELECTOR) ||
						hitTarget?.closest(DRAWER_CONTENT_SELECTOR)
					) {
						return;
					}
					if (event.pointerType === "touch") return;
					swipe.start(event);
				},
				onPointerMove(event: PointerEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onPointerMove)) return;
					if (event.pointerType !== "touch") swipe.move(event);
				},
				onPointerUp(event: PointerEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onPointerUp)) return;
					lastPointerType = "";
					if (event.pointerType !== "touch") swipe.end(event);
				},
				onPointerCancel(event: PointerEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onPointerCancel)) return;
					lastPointerType = "";
					if (event.pointerType !== "touch") swipe.end(event);
				},
				onTouchStart(event: TouchEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onTouchStart)) return;
					if (lastPointerType === "pen" && ignoreNextTouchStartFromPen) {
						ignoreNextTouchStartFromPen = false;
						touchState = null;
						return;
					}
					if (!dialog.open() || !dialog.present()) {
						touchState = null;
						return;
					}
					const touch = event.touches[0];
					if (!touch || event.composedPath().some(isRangeInput)) return;
					const target = event.target instanceof Element ? event.target : event.currentTarget;
					if (!event.currentTarget.contains(target)) {
						ignoreTouchSwipe = true;
						touchState = null;
						return;
					}
					const hitTarget = elementAtPoint({ x: touch.clientX, y: touch.clientY });
					if (hitTarget?.closest(SWIPE_IGNORE_SELECTOR)) {
						ignoreTouchSwipe = true;
						touchState = null;
						return;
					}

					ignoreTouchSwipe = false;
					const direction = drawer.swipeDirection();
					const axis: ScrollAxis =
						direction === "left" || direction === "right" ? "horizontal" : "vertical";
					const crossAxis: ScrollAxis = axis === "vertical" ? "horizontal" : "vertical";
					const scrollTarget = findScrollableTouchTarget(target, event.currentTarget, axis);
					const hasCrossAxisScrollableContent =
						findScrollableTouchTarget(target, event.currentTarget, crossAxis) !== null;
					let allowSwipe: boolean | null = null;
					if (scrollTarget) {
						allowSwipe = isAtSwipeStartEdge(scrollTarget, axis, direction) ? null : false;
					}
					touchState = {
						startX: touch.clientX,
						startY: touch.clientY,
						lastX: touch.clientX,
						lastY: touch.clientY,
						scrollTarget,
						hasCrossAxisScrollableContent,
						allowSwipe,
						preserveNativeCrossAxisScroll: false,
						drawerAxisAttributed: false,
					};
					swipe.start(event, { deferred: scrollTarget !== null });
				},
				onTouchMove(event: TouchEvent & { currentTarget: HTMLDivElement; target: Element }) {
					callHandler(event, local.onTouchMove);
				},
				onTouchEnd(event: TouchEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onTouchEnd)) return;
					swipe.end(event);
					resetTouchTracking();
				},
				onTouchCancel(event: TouchEvent & { currentTarget: HTMLDivElement; target: Element }) {
					if (callHandler(event, local.onTouchCancel)) return;
					swipe.end(event);
					resetTouchTracking();
				},
			},
			getOpenTransitionStateProps({
				open: dialog.open,
				present: dialog.present,
				status: dialog.transitionStatus,
			}),
		),
	});

	return <>{element()}</>;
}

export namespace DrawerViewport {
	export type Props = DrawerViewportProps;
}

function containsNode(container: HTMLElement, node: Node | null | undefined): boolean {
	return !!node && container.contains(node);
}

function isRangeInput(target: EventTarget): boolean {
	return target instanceof HTMLInputElement && target.type === "range";
}

function isTextSelectionControl(
	element: Element,
): element is HTMLInputElement | HTMLTextAreaElement {
	return element.tagName === "INPUT" || element.tagName === "TEXTAREA";
}

function shouldIgnoreSwipeForTextSelection(doc: Document, root: HTMLElement): boolean {
	const active = doc.activeElement;
	if (active && root.contains(active) && isTextSelectionControl(active)) {
		if (
			active.selectionStart !== null &&
			active.selectionEnd !== null &&
			active.selectionStart < active.selectionEnd
		) {
			return true;
		}
	}
	const selection = doc.getSelection?.();
	if (!selection || selection.isCollapsed) return false;
	const anchor =
		selection.anchorNode instanceof Element
			? selection.anchorNode
			: selection.anchorNode?.parentElement;
	const focus =
		selection.focusNode instanceof Element
			? selection.focusNode
			: selection.focusNode?.parentElement;
	return (
		selection.containsNode(root, true) || containsNode(root, anchor) || containsNode(root, focus)
	);
}

function updateTouchPosition(state: TouchScrollState, touch: Touch): void {
	state.lastX = touch.clientX;
	state.lastY = touch.clientY;
}

function shouldYieldTouchMove(
	state: TouchScrollState,
	event: TouchEvent,
	touch: Touch,
	vertical: boolean,
): boolean {
	if (state.preserveNativeCrossAxisScroll) return true;
	if (
		state.drawerAxisAttributed ||
		state.allowSwipe === true ||
		!state.hasCrossAxisScrollableContent
	) {
		return false;
	}
	if (!event.cancelable) {
		state.preserveNativeCrossAxisScroll = true;
		return true;
	}
	const drawerDelta = vertical ? touch.clientY - state.startY : touch.clientX - state.startX;
	const crossDelta = vertical ? touch.clientX - state.startX : touch.clientY - state.startY;
	if (
		Math.abs(crossDelta) >= AXIS_LOCK_SLOP &&
		Math.abs(crossDelta) > Math.abs(drawerDelta) + AXIS_LOCK_BIAS
	) {
		state.preserveNativeCrossAxisScroll = true;
		return true;
	}
	if (Math.abs(drawerDelta) >= AXIS_LOCK_SLOP) {
		state.drawerAxisAttributed = true;
		return false;
	}
	return true;
}

function getScrollMetrics(element: HTMLElement, axis: ScrollAxis): { offset: number; max: number } {
	return axis === "vertical"
		? { offset: element.scrollTop, max: Math.max(0, element.scrollHeight - element.clientHeight) }
		: { offset: element.scrollLeft, max: Math.max(0, element.scrollWidth - element.clientWidth) };
}

function hasScrollableContentOnAxis(element: HTMLElement, axis: ScrollAxis): boolean {
	return getScrollMetrics(element, axis).max > 0;
}

function dismissesFromStartEdge(direction: string, axis: ScrollAxis): boolean {
	return axis === "vertical" ? direction === "down" : direction === "right";
}

function isAtSwipeStartEdge(element: HTMLElement, axis: ScrollAxis, direction: string): boolean {
	const { offset, max } = getScrollMetrics(element, axis);
	return dismissesFromStartEdge(direction, axis) ? offset <= 0 : offset >= max;
}

function canSwipeFromScrollEdge(
	element: HTMLElement,
	axis: ScrollAxis,
	direction: string,
	delta: number,
): boolean {
	const fromStart = dismissesFromStartEdge(direction, axis);
	const movingTowardDismiss = fromStart ? delta > 0 : delta < 0;
	return movingTowardDismiss && isAtSwipeStartEdge(element, axis, direction);
}
