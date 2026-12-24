import { type JSX, onCleanup } from "solid-js";
import { useWindowMoreMenuContext } from "./WindowMoreMenuContext.tsx";

/**
 * Registers inline menu content under Window853; mount this Portal only when a menu is available.
 * Children are created inside the destination Popup and inherit its context. Pass application
 * data through props or closures rather than pre-creating menu nodes in the source context.
 */
export function WindowMoreMenuPortal(props: WindowMoreMenuPortal.Props): JSX.Element {
	const context = useWindowMoreMenuContext();
	onCleanup(context.register(() => props.children));
	return null;
}

export namespace WindowMoreMenuPortal {
	export interface Props {
		children?: JSX.Element;
	}
}
