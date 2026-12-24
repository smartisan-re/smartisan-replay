import { For } from "solid-js";
import { useWindowMoreMenuContext } from "./WindowMoreMenuContext.tsx";

/** Destination for application contributions inside the window menu. */
export function WindowMoreMenuOutlet() {
	const context = useWindowMoreMenuContext();
	return <For each={context.entries()}>{(entry) => entry.render()}</For>;
}
