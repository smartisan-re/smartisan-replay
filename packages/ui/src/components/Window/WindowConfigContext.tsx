import { createContext, useContext } from "solid-js";

export interface WindowConfigContextProps {
	portal: Node;
}

export const WindowConfigContext = createContext<WindowConfigContextProps | null>(null);

export function useWindowConfigContext() {
	const context = useContext(WindowConfigContext);
	if (!context) {
		throw new Error("useWindowConfigContext must be used within WindowConfigContext");
	}
	return context;
}

export namespace WindowConfigContext {
	export type Props = WindowConfigContextProps;
}
