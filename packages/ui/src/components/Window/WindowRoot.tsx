import { createSignal, type JSX } from "solid-js";
import { WindowRootContext } from "./WindowRootContext.tsx";

export interface WindowRootProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	children?: JSX.Element;
}

export function WindowRoot(props: WindowRootProps) {
	const [focused, setFocused] = createSignal<boolean>(true);

	return (
		<WindowRootContext.Provider
			value={{
				open: () => props.open,
				onOpenChange: (v) => props.onOpenChange(v),
				focused: focused,
				onFocusedChange: setFocused,
			}}
		>
			{props.children}
		</WindowRootContext.Provider>
	);
}
