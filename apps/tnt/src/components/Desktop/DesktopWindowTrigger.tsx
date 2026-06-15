import { useRender } from "@sos/ui";
import { callHandler } from "@sos/ui/utils";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowTriggerProps extends useRender.ComponentProps<"button"> {
	id: string;
}

export function DesktopWindowTrigger(props: DesktopWindowTriggerProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const [local, others] = splitProps(props, [
		"id",
		"onClick",
		"render",
		"class",
		"ref",
		"children",
	]);

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		desktopRootContext.openWindow(local.id);
	};

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps({ onClick: handleClick }, others),
	});

	return <>{element()}</>;
}

export namespace DesktopWindowTrigger {
	export type Props = DesktopWindowTriggerProps;
}
