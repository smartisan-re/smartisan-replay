import { useRender } from "@sos/ui";
import { callHandler } from "@sos/ui/utils";
import clsx from "clsx";
import { type Accessor, type JSX, mergeProps, splitProps } from "solid-js";
import classes from "./index.module.scss";
import { useMagnifierContext } from "./MagnifierRoot.tsx";

interface MagnifierTriggerProps extends useRender.ComponentProps<"button"> {
	animationReference: Accessor<HTMLElement>;
}

export function MagnifierTrigger(props: MagnifierTriggerProps) {
	const root = useMagnifierContext();
	const [local, others] = splitProps(props, [
		"render",
		"ref",
		"class",
		"children",
		"onPointerDown",
		"onClick",
		"animationReference",
	]);
	const onPointerDown: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (event.button !== 0 || !event.isPrimary) return;
		event.preventDefault();
		root.open(local.animationReference(), event);
	};
	const onClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		if (event.detail !== 0) return;
		root.open(local.animationReference());
	};
	return useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return clsx(classes.trigger, local.class);
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps({ type: "button" as const, "aria-label": "打开放大镜" }, others, {
			onPointerDown,
			onClick,
			get "data-active"() {
				return root.enabled() ? "" : undefined;
			},
		}),
	})();
}
