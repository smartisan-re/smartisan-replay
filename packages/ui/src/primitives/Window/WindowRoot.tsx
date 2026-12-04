import {
	createEffect,
	createMemo,
	createSignal,
	createUniqueId,
	type JSX,
	onCleanup,
	untrack,
} from "solid-js";
import type { OverlayScopeContextValue } from "../internal/overlay/OverlayScopeContext.tsx";
import { createWindowStateTransition } from "./createWindowStateTransition.ts";
import { useOptionalWindowManagerContext } from "./WindowManagerContext.tsx";
import {
	WindowRootContext,
	type WindowPlacement,
	type WindowPosition,
	type WindowPresentation,
	type WindowRootContextValue,
	type WindowSize,
	type WindowVisibility,
} from "./WindowRootContext.tsx";

export interface WindowRootProps {
	/** Stable identity used when this window is registered with Window.Manager. */
	id?: string;
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Whether this window is the active window. Defaults to true for standalone windows. */
	active?: boolean;
	/** Called when interaction inside an inactive window requests activation. */
	onActivate?: () => void;
	/** Normal or maximized layout within the current WorkArea. */
	placement?: WindowPlacement;
	defaultPlacement?: WindowPlacement;
	onPlacementChange?: (placement: WindowPlacement) => void;
	onPlacementChangeComplete?: (placement: WindowPlacement) => void;
	/** Whether the window is visible or minimized to its registered anchor. */
	visibility?: WindowVisibility;
	defaultVisibility?: WindowVisibility;
	onVisibilityChange?: (visibility: WindowVisibility) => void;
	onVisibilityChangeComplete?: (visibility: WindowVisibility) => void;
	/** Windowed or application-fullscreen presentation within the current Stage. */
	presentation?: WindowPresentation;
	defaultPresentation?: WindowPresentation;
	onPresentationChange?: (presentation: WindowPresentation) => void;
	onPresentationChangeComplete?: (presentation: WindowPresentation) => void;
	size: WindowSize;
	onSizeChange: (size: WindowSize) => void;
	position: WindowPosition;
	onPositionChange: (position: WindowPosition) => void;
	minInlineSize?: number;
	minBlockSize?: number;
	aspectRatio?: number;
	children?: JSX.Element;
}

/** Provides controlled state for all parts of a window. */
export function WindowRoot(props: WindowRootProps): JSX.Element {
	const manager = useOptionalWindowManagerContext();
	const [positionerElement, setPositionerElement] = createSignal<HTMLElement>();
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const [topLayerElement, setTopLayerElement] = createSignal<HTMLElement>();
	const [overlayScope, setOverlayScope] = createSignal<OverlayScopeContextValue>();
	const [viewportElement, setViewportElement] = createSignal<HTMLElement>();
	const [lastContentFocusElement, setLastContentFocusElement] = createSignal<HTMLElement>();
	let fullscreenPreparation: (() => void) | undefined;
	const activationExclusions = new WeakSet<EventTarget>();
	const [uncontrolledPlacement, setUncontrolledPlacement] = createSignal<WindowPlacement>(
		props.defaultPlacement ?? "normal",
	);
	const [uncontrolledVisibility, setUncontrolledVisibility] = createSignal<WindowVisibility>(
		props.defaultVisibility ?? "visible",
	);
	const [uncontrolledPresentation, setUncontrolledPresentation] = createSignal<WindowPresentation>(
		props.defaultPresentation ?? "windowed",
	);
	const id = props.id ?? `window-${createUniqueId()}`;
	const placement = createMemo(() => props.placement ?? uncontrolledPlacement());
	const visibility = createMemo(() => props.visibility ?? uncontrolledVisibility());
	const requestedPresentation = createMemo(() => props.presentation ?? uncontrolledPresentation());
	const presentation = createMemo<WindowPresentation>(() => {
		if (requestedPresentation() === "windowed" || !manager) return requestedPresentation();
		return manager.fullscreenOwnerId() === id ? "fullscreen" : "windowed";
	});
	const stateTransition = createWindowStateTransition({
		state: () => ({
			placement: placement(),
			visibility: visibility(),
			presentation: presentation(),
		}),
		anchor: positionerElement,
		onPlacementChangeComplete: () => props.onPlacementChangeComplete,
		onVisibilityChangeComplete: () => (nextVisibility) => {
			if (nextVisibility === "minimized") manager?.setWindowAvailable(id, false);
			props.onVisibilityChangeComplete?.(nextVisibility);
		},
		onPresentationChangeComplete: () => props.onPresentationChangeComplete,
	});
	const setPlacement = (next: WindowPlacement) => {
		if (next === placement()) return;
		if (props.placement === undefined) setUncontrolledPlacement(next);
		props.onPlacementChange?.(next);
	};
	const setVisibility = (next: WindowVisibility) => {
		if (next === visibility()) return;
		if (props.visibility === undefined) setUncontrolledVisibility(next);
		props.onVisibilityChange?.(next);
	};
	const setPresentation = (next: WindowPresentation) => {
		if (next === requestedPresentation()) {
			// The controlled request may still be `fullscreen` after another window
			// became the effective owner. An explicit action must be able to reclaim it.
			if (next === "fullscreen" && manager && manager.fullscreenOwnerId() !== id) {
				manager.requestFullscreen(id);
			}
			return;
		}
		if (next === "windowed") manager?.releaseFullscreen(id);
		if (props.presentation === undefined) setUncontrolledPresentation(next);
		props.onPresentationChange?.(next);
	};

	const context: WindowRootContextValue = {
		id,
		open: () => props.open,
		setOpen: (open) => props.onOpenChange(open),
		active: () => manager?.isWindowActive(id) ?? props.active ?? true,
		requestActivation: () => {
			const wasMinimized = visibility() === "minimized";
			if (wasMinimized) setVisibility("visible");
			if (manager) {
				if (wasMinimized) queueMicrotask(() => manager.activateWindow(id));
				else manager.activateWindow(id);
			} else if (!(props.active ?? true)) {
				props.onActivate?.();
			}
		},
		activationExclusions,
		placement,
		setPlacement,
		visibility,
		setVisibility,
		presentation,
		setPresentation,
		transitioningAxes: stateTransition.transitioningAxes,
		renderedPlacement: () => stateTransition.renderedState().placement,
		renderedVisibility: () => stateTransition.renderedState().visibility,
		renderedPresentation: () => stateTransition.renderedState().presentation,
		layer: () => manager?.windowLayer(id),
		size: () => props.size,
		setSize: (size) => props.onSizeChange(size),
		position: () => props.position,
		setPosition: (position) => props.onPositionChange(position),
		minInlineSize: () => props.minInlineSize ?? 200,
		minBlockSize: () => props.minBlockSize ?? 200,
		aspectRatio: () => props.aspectRatio,
		registerFullscreenPreparation: (prepare) => {
			fullscreenPreparation = prepare;
			return () => {
				if (fullscreenPreparation === prepare) fullscreenPreparation = undefined;
			};
		},
		positionerElement,
		setPositionerElement,
		popupElement,
		setPopupElement,
		topLayerElement,
		setTopLayerElement,
		overlayScope,
		setOverlayScope,
		viewportElement,
		setViewportElement,
		lastContentFocusElement,
		setLastContentFocusElement,
	};

	if (manager) {
		const unregister = manager.registerWindow(id, {
			popupElement,
			prepareFullscreen: () => fullscreenPreparation?.(),
			focusContent: () => {
				const lastFocused = lastContentFocusElement();
				if (lastFocused?.isConnected && !lastFocused.closest("[inert]")) {
					lastFocused.focus({ preventScroll: true });
					if (lastFocused.ownerDocument.activeElement === lastFocused) return;
				}
				(viewportElement() ?? popupElement())?.focus({ preventScroll: true });
			},
			exitFullscreen: () => setPresentation("windowed"),
			restore: () => {
				if (!props.open) props.onOpenChange(true);
				setVisibility("visible");
			},
		});
		onCleanup(unregister);
		createEffect(() => {
			const open = props.open;
			const currentVisibility = visibility();
			manager.setWindowAvailable(id, open && currentVisibility === "visible", {
				// A minimizing window leaves the active set immediately, but keeps its old
				// layer so its exit animation cannot jump behind another window.
				retainLayer: open && currentVisibility === "minimized",
			});
		});
		createEffect(() => {
			const shouldOwnFullscreen =
				props.open && visibility() === "visible" && requestedPresentation() === "fullscreen";
			untrack(() => {
				if (shouldOwnFullscreen) manager.requestFullscreen(id);
				else manager.releaseFullscreen(id);
			});
		});
	}

	return <WindowRootContext.Provider value={context}>{props.children}</WindowRootContext.Provider>;
}

export namespace WindowRoot {
	export type Props = WindowRootProps;
	export type Placement = WindowPlacement;
	export type Visibility = WindowVisibility;
	export type Presentation = WindowPresentation;
	export type TransitionAxis = import("./createWindowStateTransition.ts").WindowTransitionAxis;
}
