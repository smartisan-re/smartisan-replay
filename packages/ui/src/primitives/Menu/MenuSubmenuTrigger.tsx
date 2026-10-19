import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createMenuItemInteraction } from "./createMenuItemInteraction.ts";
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
	const parent = context.parent;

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
		"onBlur",
		"onKeyDown",
		"onPointerMove",
		"onPointerLeave",
		"data-highlighted",
		"data-open",
	]);
	let triggerElement: HTMLElement | undefined;
	const interaction = createMenuItemInteraction(parent, () => triggerElement);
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
		if (callHandler(event, local.onFocus)) return;
		interaction.focus(event);
		if (!context.open()) parent.closeSubmenu(false);
	};

	const handleBlur: JSX.EventHandler<HTMLDivElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onBlur)) return;
		interaction.blur();
	};

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onKeyDown)) return;
		parent.setPointerNavigation(false);
		context.setPointerNavigation(false);
		if (!["ArrowRight", "Enter", " "].includes(event.key)) return;
		event.preventDefault();
		if (context.open()) context.focusItem("first");
		else open("first");
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove)) return;
		if (!interaction.pointerMove(event)) return;
		if (local.disabled || context.disabled()) {
			context.cancelHoverTimers();
			parent.closeSubmenu(false);
			return;
		}
		context.cancelHoverTimers();
		if (!context.open()) {
			parent.closeSubmenu(false);
			context.scheduleOpen(false);
		}
	};

	const handlePointerLeave: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerLeave)) return;
		interaction.pointerLeave(event);
		if (event.pointerType === "touch") return;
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
				return local.tabIndex ?? (context.open() || interaction.highlighted() ? 0 : -1);
			},
			get ["data-highlighted"]() {
				return interaction.highlighted() ? "" : undefined;
			},
			get ["data-open"]() {
				return context.open() ? "" : undefined;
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
			onBlur: handleBlur,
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
