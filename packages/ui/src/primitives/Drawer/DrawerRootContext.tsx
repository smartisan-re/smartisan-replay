import { createContext, type Accessor, useContext } from "solid-js";

export type DrawerSwipeDirection = "up" | "down" | "left" | "right";

export interface DrawerSwipeVisualState {
	movementX: string;
	movementY: string;
	progress: string;
	strength: string;
}

export interface DrawerRootContextValue {
	swipeDirection: Accessor<DrawerSwipeDirection>;
	popupHeight: Accessor<number>;
	setPopupHeight: (height: number) => void;
	getSwipeVisualState: () => DrawerSwipeVisualState;
	setSwipeVisualStateGetter: (getter: (() => DrawerSwipeVisualState) | undefined) => void;
}

export const DrawerRootContext = createContext<DrawerRootContextValue>();

export function useDrawerRootContext(): DrawerRootContextValue {
	const context = useContext(DrawerRootContext);
	if (!context) throw new Error("Drawer parts must be placed inside <Drawer.Root>.");
	return context;
}
