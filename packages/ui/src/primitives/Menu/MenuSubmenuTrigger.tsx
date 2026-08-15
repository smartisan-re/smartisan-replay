import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { registerMenuItemLabel } from "./MenuItemMetadata.ts";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export interface MenuSubmenuTriggerProps extends useRender.ComponentProps<"div"> {
	/** Overrides the text used to match the trigger during typeahead navigation. */
	label?: string;
	disabled?: boolean;
}

/** A menu item that opens its nested submenu. */
export function MenuSubmenuTrigger(props: MenuSubmenuTriggerProps): JSX.Element {
	const context = useMenuRootContext();
	if (!context.parent) {
		throw new Error("<Menu.SubmenuTrigger> must be placed inside <Menu.SubmenuRoot>.");
	}

	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"id",
		"role",
		"tabIndex",
		"disabled",
		"label",
		"onClick",
		"onFocus",
		"onKeyDown",
		"onPointerMove",
		"onPointerLeave",
	]);
	let triggerElement: HTMLElement | undefined;
	let unregisterLabel: (() => void) | undefined;

	onCleanup(() => {
		unregisterLabel?.();
		if (context.triggerElement() === triggerElement) context.setTriggerElement(undefined);
		if (context.anchorElement() === triggerElement) context.setAnchorElement(undefined);
	});

	const open = (focus: "first" | "last" | false) => {
		if (!triggerElement || local.disabled || context.disabled()) return;
		context.setAnchorElement(triggerElement);
		context.setReturnFocusElement(triggerElement);
		context.setOpen(true, { focus, restoreFocus: false });
	};

	const handleClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onClick)) return;
		if (context.open()) {
			context.setOpen(false, { restoreFocus: true });
		} else {
			open("first");
		}
	};

	const handleFocus: JSX.EventHandler<HTMLDivElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocus) || context.open()) return;
		context.parent?.closeSubmenu(false);
	};

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onKeyDown)) return;
		if (!["ArrowRight", "Enter", " "].includes(event.key)) return;
		event.preventDefault();
		if (context.open()) context.focusItem("first");
		else open("first");
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove)) return;
		event.currentTarget.focus({ preventScroll: true });
		if (local.disabled || context.disabled()) {
			context.cancelHoverTimers();
			context.parent?.closeSubmenu(false);
			return;
		}
		context.cancelHoverTimers();
		if (!context.open()) {
			context.parent?.closeSubmenu(false);
			context.scheduleOpen(false);
		}
	};

	const handlePointerLeave: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerLeave)) return;
		context.scheduleClose();
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			triggerElement = element;
			context.setTriggerElement(element);
			context.setAnchorElement(element);
			context.setReturnFocusElement(element);
			unregisterLabel?.();
			unregisterLabel = registerMenuItemLabel(element, () => local.label);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get id() {
				return local.id ?? context.triggerId;
			},
			get role() {
				return local.role ?? "menuitem";
			},
			get tabIndex() {
				return local.tabIndex ?? -1;
			},
			get ["aria-disabled"]() {
				return local.disabled || context.disabled() || undefined;
			},
			get ["aria-controls"]() {
				return context.popupId;
			},
			get ["aria-expanded"]() {
				return context.open();
			},
			"aria-haspopup": "menu" as const,
			onClick: handleClick,
			onFocus: handleFocus,
			onKeyDown: handleKeyDown,
			onPointerMove: handlePointerMove,
			onPointerLeave: handlePointerLeave,
		}),
	});

	return <>{element()}</>;
}

export namespace MenuSubmenuTrigger {
	export type Props = MenuSubmenuTriggerProps;
}
