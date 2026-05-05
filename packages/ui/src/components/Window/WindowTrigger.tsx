import { callHandler } from "@sos/ui/utils";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowTriggerProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {}

export function WindowTrigger(props: WindowTriggerProps) {
	const windowRootContext = useWindowRootContext();

	const merged = mergeProps({ type: "button" } as const, props);
	const [local, others] = splitProps(merged, ["onClick"]);

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		windowRootContext.onOpenChange(true);
	};

	return <button onClick={handleClick} {...others} />;
}

export namespace WindowTrigger {
	export type Props = WindowTriggerProps;
}
