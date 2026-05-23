import { callHandler } from "@sos/ui/utils";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowTriggerProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
	id: string;
}

export function DesktopWindowTrigger(props: DesktopWindowTriggerProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const merged = mergeProps({ type: "button" } as const, props);
	const [local, others] = splitProps(merged, ["id", "onClick"]);

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		desktopRootContext.openWindow(local.id);
	};

	return <button onClick={handleClick} {...others} />;
}

export namespace DesktopWindowTrigger {
	export type Props = DesktopWindowTriggerProps;
}
