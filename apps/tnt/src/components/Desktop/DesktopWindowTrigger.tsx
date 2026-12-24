import { Window } from "@sos/ui/primitive";
import { callHandler } from "@sos/ui/utils";
import { type JSX, splitProps } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowTriggerProps extends Omit<Window.MinimizeAnchor.Props, "for"> {
	id: string;
}

export function DesktopWindowTrigger(props: DesktopWindowTriggerProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const [local, others] = splitProps(props, ["id", "onClick"]);
	return (
		<Window.MinimizeAnchor
			for={local.id}
			{...others}
			onClick={(event) => {
				if (!callHandler(event, local.onClick)) desktopRootContext.openWindow(local.id);
			}}
		/>
	);
}

export namespace DesktopWindowTrigger {
	export type Props = DesktopWindowTriggerProps;
}
