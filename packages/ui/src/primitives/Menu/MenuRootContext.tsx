import type { ReferenceElement } from "@floating-ui/dom";
import { createContext, type Accessor, useContext } from "solid-js";
import type { OpenTransitionStatus } from "../internal/transition/createOpenTransition.ts";

export type MenuFocusTarget = "first" | "last";
export type MenuInitialFocus = MenuFocusTarget | "popup" | false;
export type MenuRootKind = "context-menu" | "menu";

export interface MenuTriggerPressOptions {
	activationDelay: number;
	minimumMovement: number;
}

export interface MenuRootContextValue {
	open: Accessor<boolean>;
	present: Accessor<boolean>;
	transitionStatus: Accessor<OpenTransitionStatus>;
	disabled: Accessor<boolean>;
	loopFocus: Accessor<boolean>;
	activeItem: Accessor<HTMLElement | null>;
	setActiveItem: (item: HTMLElement | null) => void;
	pointerNavigation: Accessor<boolean>;
	setPointerNavigation: (pointer: boolean) => void;
	restoreFocus: Accessor<boolean>;
	initialFocus: Accessor<MenuInitialFocus>;
	kind: MenuRootKind;
	isSubmenu: boolean;
	parent: MenuRootContextValue | undefined;
	setOpen: (open: boolean, options: { focus?: MenuInitialFocus; restoreFocus: boolean }) => void;
	closeTree: (restoreFocus: boolean) => void;
	closeSubmenu: (restoreFocus?: boolean) => void;
	registerOpenSubmenu: (submenu: MenuRootContextValue) => void;
	unregisterOpenSubmenu: (submenu: MenuRootContextValue) => void;
	containsEvent: (event: Event) => boolean;
	scheduleOpen: (focus: MenuInitialFocus) => void;
	scheduleClose: () => void;
	cancelHoverTimers: () => void;
	cancelTreeHoverTimers: () => void;
	popupId: string;
	triggerId: string;
	anchorElement: Accessor<ReferenceElement | undefined>;
	setAnchorElement: (element: ReferenceElement | undefined) => void;
	triggerElement: Accessor<HTMLElement | undefined>;
	setTriggerElement: (element: HTMLElement | undefined) => void;
	returnFocusElement: Accessor<HTMLElement | undefined>;
	setReturnFocusElement: (element: HTMLElement | undefined) => void;
	positionerElement: Accessor<HTMLElement | undefined>;
	setPositionerElement: (element: HTMLElement | undefined) => void;
	internalBackdropElement: Accessor<HTMLElement | undefined>;
	setInternalBackdropElement: (element: HTMLElement | undefined) => void;
	portalElement: Accessor<HTMLElement | undefined>;
	setPortalElement: (element: HTMLElement | undefined) => void;
	popupElement: Accessor<HTMLElement | undefined>;
	setPopupElement: (element: HTMLElement | undefined) => void;
	focusItem: (target: MenuFocusTarget) => void;
	beginTriggerPress: (event: MouseEvent, options: MenuTriggerPressOptions) => void;
	activateItemOnMouseUp: (event: MouseEvent, item: HTMLElement) => void;
}

export const MenuRootContext = createContext<MenuRootContextValue>();

export function useMenuRootContext(): MenuRootContextValue {
	const context = useContext(MenuRootContext);
	if (!context) throw new Error("Menu parts must be placed inside <Menu.Root>.");
	return context;
}
