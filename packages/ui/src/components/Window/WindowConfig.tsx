import { type JSX, splitProps } from "solid-js";
import { WindowConfigContext } from "./WindowConfigContext.tsx";

interface WindowConfigProps extends WindowConfigContext.Props {
	children?: JSX.Element;
}

export function WindowConfig(props: WindowConfigProps): JSX.Element {
	const [local, others] = splitProps(props, ["children"]);
	return (
		<WindowConfigContext.Provider value={others}>{local.children}</WindowConfigContext.Provider>
	);
}

export namespace WindowConfig {
	export type Props = WindowConfigProps;
}
