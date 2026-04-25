import { type Accessor, createContext, useContext } from "solid-js";

export interface WindowSize {
	inline: number;
	block: number;
}

export interface WindowPosition {
	x: number;
	y: number;
}

export interface WindowRootContextProps {
	open: Accessor<boolean>;
	onOpenChange: (open: boolean) => void;

	focused: Accessor<boolean>;
	onFocusedChange: (focused: boolean) => void;

	size: Accessor<WindowSize>;
	onSizeChange: (size: WindowSize) => void;

	position: Accessor<WindowPosition>;
	onPositionChange: (position: WindowPosition) => void;

	minInlineSize: number;
	minBlockSize: number;
}

export const WindowRootContext = createContext<WindowRootContextProps | null>(null);

export function useWindowRootContext() {
	const context = useContext(WindowRootContext);
	if (!context) {
		throw new Error("useWindowRootContext must be used within WindowRootContext");
	}
	return context;
}

export namespace WindowRootContext {
	export type Props = WindowRootContextProps;
}
