import { type Accessor, createContext, type Setter, useContext } from "solid-js";
import type { OverlayScopeContextValue } from "../internal/overlay/OverlayScopeContext.tsx";
import type { WindowTransitionAxis } from "./createWindowStateTransition.ts";

export interface WindowSize {
	inline: number;
	block: number;
}

export interface WindowPosition {
	x: number;
	y: number;
}

export type WindowPlacement = "normal" | "maximized";
export type WindowVisibility = "visible" | "minimized";
export type WindowPresentation = "windowed" | "fullscreen";

export interface WindowRootContextValue {
	id: string;
	open: Accessor<boolean>;
	setOpen: (open: boolean) => void;
	active: Accessor<boolean>;
	requestActivation: () => void;
	activationExclusions: WeakSet<EventTarget>;
	placement: Accessor<WindowPlacement>;
	setPlacement: (placement: WindowPlacement) => void;
	visibility: Accessor<WindowVisibility>;
	setVisibility: (visibility: WindowVisibility) => void;
	presentation: Accessor<WindowPresentation>;
	setPresentation: (presentation: WindowPresentation) => void;
	transitioningAxes: Accessor<ReadonlySet<WindowTransitionAxis>>;
	/** State currently used to derive visual geometry during a CSS transition. */
	renderedPlacement: Accessor<WindowPlacement>;
	renderedVisibility: Accessor<WindowVisibility>;
	renderedPresentation: Accessor<WindowPresentation>;
	layer: Accessor<number | undefined>;
	size: Accessor<WindowSize>;
	setSize: (size: WindowSize) => void;
	position: Accessor<WindowPosition>;
	setPosition: (position: WindowPosition) => void;
	minInlineSize: Accessor<number>;
	minBlockSize: Accessor<number>;
	aspectRatio: Accessor<number | undefined>;
	registerFullscreenPreparation: (prepare: () => void) => () => void;
	positionerElement: Accessor<HTMLElement | undefined>;
	setPositionerElement: Setter<HTMLElement | undefined>;
	popupElement: Accessor<HTMLElement | undefined>;
	setPopupElement: Setter<HTMLElement | undefined>;
	topLayerElement: Accessor<HTMLElement | undefined>;
	setTopLayerElement: Setter<HTMLElement | undefined>;
	overlayScope: Accessor<OverlayScopeContextValue | undefined>;
	setOverlayScope: Setter<OverlayScopeContextValue | undefined>;
	viewportElement: Accessor<HTMLElement | undefined>;
	setViewportElement: Setter<HTMLElement | undefined>;
	lastContentFocusElement: Accessor<HTMLElement | undefined>;
	setLastContentFocusElement: Setter<HTMLElement | undefined>;
}

export const WindowRootContext = createContext<WindowRootContextValue>();

export function useOptionalWindowRootContext(): WindowRootContextValue | undefined {
	return useContext(WindowRootContext);
}

export function useWindowRootContext(): WindowRootContextValue {
	const context = useOptionalWindowRootContext();
	if (!context) throw new Error("Window parts must be used within Window.Root");
	return context;
}
