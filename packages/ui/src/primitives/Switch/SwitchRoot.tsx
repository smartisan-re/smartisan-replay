import { createMemo, createSignal, type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createSwitchStateAttributes, SwitchRootContext } from "./SwitchRootContext.tsx";

export interface SwitchRootProps extends Omit<
	useRender.ComponentProps<"button">,
	"type" | "role" | "aria-checked" | "aria-readonly"
> {
	/** The controlled checked state. */
	checked?: boolean;
	/** The initial checked state when uncontrolled. @default false */
	defaultChecked?: boolean;
	/** Called when an interaction requests a checked-state change. */
	onCheckedChange?: (checked: boolean) => void;
	/** Prevents changes without disabling focus or the normal appearance. */
	readOnly?: boolean;
}

/** A button-based switch. Custom render functions must also render a native button. */
export function SwitchRoot(props: SwitchRootProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"checked",
		"defaultChecked",
		"onCheckedChange",
		"disabled",
		"readOnly",
		"onClick",
	]);
	const [uncontrolledChecked, setUncontrolledChecked] = createSignal(local.defaultChecked ?? false);
	const checked = createMemo(() => local.checked ?? uncontrolledChecked());
	const disabled = createMemo(() => local.disabled ?? false);
	const readOnly = createMemo(() => local.readOnly ?? false);
	const context = { checked, disabled, readOnly };

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick) || disabled() || readOnly()) return;
		const nextChecked = !checked();
		if (local.checked === undefined) setUncontrolledChecked(nextChecked);
		local.onCheckedChange?.(nextChecked);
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
		props: mergeProps(others, createSwitchStateAttributes(context), {
			type: "button" as const,
			role: "switch" as const,
			get disabled() {
				return disabled();
			},
			get ["aria-checked"]() {
				return checked();
			},
			get ["aria-readonly"]() {
				return readOnly() || undefined;
			},
			onClick: handleClick,
		}),
	});

	return <SwitchRootContext.Provider value={context}>{element()}</SwitchRootContext.Provider>;
}

export namespace SwitchRoot {
	export type Props = SwitchRootProps;
}
