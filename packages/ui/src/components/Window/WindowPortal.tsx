import { type JSX, splitProps } from "solid-js";
import { Portal } from "solid-js/web";
import { useWindowConfigContext } from "./WindowConfigContext.tsx";

export interface WindowPortalProps {
	children?: JSX.Element;
}

export function WindowPortal(props: WindowPortalProps) {
	const windowConfigContext = useWindowConfigContext();
	const [local, other] = splitProps(windowConfigContext, ["portal"]);

	return <Portal mount={local.portal}>{props.children}</Portal>;
}

export namespace WindowPortal {
	export type Props = WindowPortalProps;
}
