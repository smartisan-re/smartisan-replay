import { createEffect, createSignal, on, type JSX, type Ref } from "solid-js";
import {
	WindowManagerContext,
	type WindowBoundaryRect,
	type WindowManagerContextValue,
	type WindowManagerRegistration,
} from "./WindowManagerContext.tsx";

export interface WindowManagerProps {
	/** Allows the host to exit fullscreen and restore or activate a managed window. */
	ref?: Ref<WindowManager.Handle>;
	/** First z-index assigned to a managed window. @default 0 */
	baseLayer?: number;
	/** Layer assigned to a fullscreen window. @default 2147483647 */
	fullscreenLayer?: number;
	/** Called whenever the manager enters or leaves application fullscreen. */
	onFullscreenChange?: (fullscreen: boolean) => void;
	/** Called when the topmost available window changes. */
	onActiveWindowChange?: (id: string | undefined) => void;
	children?: JSX.Element;
}

/** Coordinates activation, stacking, boundaries, and minimize anchors for a window collection. */
export function WindowManager(props: WindowManagerProps): JSX.Element {
	const [stackOrder, setStackOrder] = createSignal<string[]>([]);
	const [availableWindows, setAvailableWindows] = createSignal<Set<string>>(new Set());
	const [stageElement, setStageElement] = createSignal<HTMLElement>();
	const [stageRect, setStageRect] = createSignal<WindowBoundaryRect>();
	const [workAreaElement, setWorkAreaElement] = createSignal<HTMLElement>();
	const [workAreaRect, setWorkAreaRect] = createSignal<WindowBoundaryRect>();
	const registrations = new Map<string, WindowManagerRegistration>();
	const anchors = new Map<string, HTMLElement>();
	const [anchorsVersion, setAnchorsVersion] = createSignal(0);
	const [fullscreenOwnerId, setFullscreenOwnerIdSignal] = createSignal<string>();

	const setFullscreenOwnerId = (id: string | undefined) => {
		const previousId = fullscreenOwnerId();
		if (previousId === id) return;
		setFullscreenOwnerIdSignal(id);
		if ((previousId === undefined) !== (id === undefined)) {
			props.onFullscreenChange?.(id !== undefined);
		}
	};

	const activeWindowId = () => {
		const order = stackOrder();
		const available = availableWindows();
		const fullscreenOwner = fullscreenOwnerId();
		if (fullscreenOwner && available.has(fullscreenOwner)) return fullscreenOwner;
		for (let index = order.length - 1; index >= 0; index -= 1) {
			const id = order[index];
			if (id && available.has(id)) return id;
		}
		return undefined;
	};

	createEffect(on(activeWindowId, (id) => props.onActiveWindowChange?.(id)));

	const focusTopWindow = () => {
		const id = activeWindowId();
		if (!id) return;
		queueMicrotask(() => registrations.get(id)?.popupElement()?.focus({ preventScroll: true }));
	};

	const setWindowAvailable: WindowManagerContextValue["setWindowAvailable"] = (
		id,
		available,
		options,
	) => {
		if (!registrations.has(id)) return;
		const wasActive = activeWindowId() === id;
		if (!available && fullscreenOwnerId() === id) setFullscreenOwnerId(undefined);
		setAvailableWindows((current) => {
			if (current.has(id) === available) return current;
			const next = new Set(current);
			if (available) next.add(id);
			else next.delete(id);
			return next;
		});
		setStackOrder((current) => {
			const included = current.includes(id);
			if (available && !included) return [...current, id];
			if (!available && !options?.retainLayer && included) {
				return current.filter((entry) => entry !== id);
			}
			return current;
		});
		// Focus moves as soon as minimization starts. The old layer may be kept
		// independently until the Positioner's CSS transition has completed.
		if (!available && wasActive) focusTopWindow();
	};

	const activateWindow: WindowManagerContextValue["activateWindow"] = (id, options) => {
		const current = stackOrder();
		if (!registrations.has(id) || !availableWindows().has(id) || !current.includes(id)) return;
		const fullscreenOwner = fullscreenOwnerId();
		if (fullscreenOwner && fullscreenOwner !== id) return;
		// A minimizing window may still occupy the highest visual layer. Focusing
		// the already-active window beneath it must not reorder either layer.
		if (activeWindowId() !== id) {
			setStackOrder([...current.filter((entry) => entry !== id), id]);
		}
		if (options?.focus) {
			queueMicrotask(() => registrations.get(id)?.popupElement()?.focus({ preventScroll: true }));
		}
	};

	const exitFullscreen = () => {
		const id = fullscreenOwnerId();
		if (!id) return;
		// Release isolation before asking the Root to restore its windowed geometry.
		setFullscreenOwnerId(undefined);
		const registration = registrations.get(id);
		registration?.exitFullscreen();
		queueMicrotask(() => registration?.focusContent());
	};

	const context: WindowManagerContextValue = {
		baseLayer: () => props.baseLayer ?? 0,
		fullscreenLayer: () => props.fullscreenLayer ?? 2147483647,
		activeWindowId,
		fullscreenOwnerId,
		registerWindow: (id, registration) => {
			const current = registrations.get(id);
			if (current && current !== registration) {
				throw new Error(`Window.Manager already contains a window with id "${id}"`);
			}
			registrations.set(id, registration);
			return () => {
				if (registrations.get(id) !== registration) return;
				setWindowAvailable(id, false);
				registrations.delete(id);
			};
		},
		setWindowAvailable,
		activateWindow,
		restoreWindow: (id) => {
			const registration = registrations.get(id);
			if (!registration) return;
			registration.restore();
			queueMicrotask(() => activateWindow(id, { focus: true }));
		},
		isWindowActive: (id) => activeWindowId() === id,
		isWindowInert: (id) => {
			const ownerId = fullscreenOwnerId();
			return ownerId !== undefined && ownerId !== id;
		},
		windowLayer: (id) => {
			const index = stackOrder().indexOf(id);
			return (props.baseLayer ?? 0) + Math.max(index, 0);
		},
		hasFullscreenWindow: () => fullscreenOwnerId() !== undefined,
		requestFullscreen: (id) => {
			const registration = registrations.get(id);
			if (!registration || !availableWindows().has(id)) return;
			const previousOwnerId = fullscreenOwnerId();
			if (previousOwnerId === id) return;
			registration.prepareFullscreen();
			// Assign the new owner first so replacing one fullscreen window never
			// exposes the rest of the desktop between the two state changes.
			setFullscreenOwnerId(id);
			if (previousOwnerId) registrations.get(previousOwnerId)?.exitFullscreen();
			const current = stackOrder();
			setStackOrder([...current.filter((entry) => entry !== id), id]);
			queueMicrotask(() => registrations.get(id)?.focusContent());
		},
		releaseFullscreen: (id) => {
			if (fullscreenOwnerId() === id) setFullscreenOwnerId(undefined);
		},
		exitFullscreen,
		stageElement,
		setStageElement,
		stageRect,
		setStageRect,
		workAreaElement,
		setWorkAreaElement,
		workAreaRect,
		setWorkAreaRect,
		registerMinimizeAnchor: (id, element) => {
			anchors.set(id, element);
			setAnchorsVersion((version) => version + 1);
			return () => {
				if (anchors.get(id) !== element) return;
				anchors.delete(id);
				setAnchorsVersion((version) => version + 1);
			};
		},
		minimizeAnchor: (id) => {
			anchorsVersion();
			return anchors.get(id);
		},
	};

	if (typeof props.ref === "function") {
		props.ref({ exitFullscreen, restoreWindow: context.restoreWindow });
	}

	return (
		<WindowManagerContext.Provider value={context}>{props.children}</WindowManagerContext.Provider>
	);
}

export namespace WindowManager {
	export type Props = WindowManagerProps;
	export type Handle = Pick<WindowManagerContextValue, "exitFullscreen" | "restoreWindow">;
}
