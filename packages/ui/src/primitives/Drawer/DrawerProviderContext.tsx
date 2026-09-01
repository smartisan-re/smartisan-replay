import { createContext, type Accessor, useContext } from "solid-js";

export interface DrawerVisualState {
	swipeProgress: number;
	frontmostHeight: number;
}

export interface DrawerVisualStateStore {
	swipeProgress: Accessor<number>;
	frontmostHeight: Accessor<number>;
	set: (state: Partial<DrawerVisualState>) => void;
}

export interface DrawerProviderContextValue {
	active: Accessor<boolean>;
	setDrawerOpen: (drawer: object, open: boolean) => void;
	removeDrawer: (drawer: object) => void;
	visualState: DrawerVisualStateStore;
}

export const DrawerProviderContext = createContext<DrawerProviderContextValue>();

export function useDrawerProviderContext(): DrawerProviderContextValue | undefined {
	return useContext(DrawerProviderContext);
}
