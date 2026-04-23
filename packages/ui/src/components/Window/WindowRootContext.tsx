import { createContext, useContext } from "solid-js";

export interface WindowRootContextProps {
	open: () => boolean;
	onOpenChange: (open: boolean) => void;

	focused: () => boolean;
	onFocusedChange: (focused: boolean) => void;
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
