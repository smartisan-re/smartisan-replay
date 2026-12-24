import { createContext, createSignal, type JSX, useContext } from "solid-js";

interface WindowMoreMenuEntry {
	render: () => JSX.Element;
}

export function createWindowMoreMenu() {
	const [entries, setEntries] = createSignal<WindowMoreMenuEntry[]>([]);
	const register = (render: () => JSX.Element) => {
		const entry = { render };
		setEntries((current) => [...current, entry]);
		return () => setEntries((current) => current.filter((item) => item !== entry));
	};
	return { entries, register };
}

export const WindowMoreMenuContext = createContext<ReturnType<typeof createWindowMoreMenu>>();

export function useWindowMoreMenuContext() {
	return useContext(WindowMoreMenuContext)!;
}
