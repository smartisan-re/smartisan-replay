import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createMenuItemInteraction } from "./createMenuItemInteraction.ts";
import { registerMenuItemLabel } from "./MenuItemMetadata.ts";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export interface MenuLinkItemProps extends useRender.ComponentProps<"a"> {
	/** Whether activating the link closes the menu. @default false */
	closeOnClick?: boolean;
	/** Overrides the text used to match the item during typeahead navigation. */
	label?: string;
	disabled?: boolean;
}

/** A navigational link that participates in menu keyboard navigation. */
export function MenuLinkItem(props: MenuLinkItemProps): JSX.Element {
	const context = useMenuRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"role",
		"tabIndex",
		"disabled",
		"closeOnClick",
		"label",
		"onClick",
		"onFocus",
		"onBlur",
		"onMouseUp",
		"onPointerMove",
		"onPointerLeave",
		"data-highlighted",
	]);
	let itemElement: HTMLElement | undefined;
	const interaction = createMenuItemInteraction(context, () => itemElement);
	let unregisterLabel: (() => void) | undefined;
	onCleanup(() => unregisterLabel?.());

	const handleClick: JSX.EventHandler<HTMLAnchorElement, MouseEvent> = (event) => {
		if (local.disabled) {
			event.preventDefault();
			return;
		}
		if (callHandler(event, local.onClick)) return;
		if (local.closeOnClick ?? false) context.closeTree(true);
	};

	const handlePointerMove: JSX.EventHandler<HTMLAnchorElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove)) return;
		if (!interaction.pointerMove(event)) return;
		context.closeSubmenu(false);
	};

	const handleFocus: JSX.EventHandler<HTMLAnchorElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocus)) return;
		interaction.focus(event);
		context.closeSubmenu(false);
	};

	const handleBlur: JSX.EventHandler<HTMLAnchorElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onBlur)) return;
		interaction.blur();
	};

	const handlePointerLeave: JSX.EventHandler<HTMLAnchorElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerLeave)) return;
		interaction.pointerLeave(event);
	};

	const handleMouseUp: JSX.EventHandler<HTMLAnchorElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onMouseUp) || !itemElement) return;
		context.activateItemOnMouseUp(event, itemElement);
	};

	const element = useRender({
		get render() {
			return local.render ?? "a";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLAnchorElement) => {
			itemElement = element;
			unregisterLabel?.();
			unregisterLabel = registerMenuItemLabel(element, () => local.label);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get role() {
				return local.role ?? "menuitem";
			},
			get tabIndex() {
				return local.tabIndex ?? (context.open() && interaction.highlighted() ? 0 : -1);
			},
			get ["data-highlighted"]() {
				return interaction.highlighted() ? "" : undefined;
			},
			get ["aria-disabled"]() {
				return local.disabled || undefined;
			},
			onClick: handleClick,
			onFocus: handleFocus,
			onBlur: handleBlur,
			onMouseUp: handleMouseUp,
			onPointerMove: handlePointerMove,
			onPointerLeave: handlePointerLeave,
		}),
	});

	return <>{element()}</>;
}

export namespace MenuLinkItem {
	export type Props = MenuLinkItemProps;
}
