import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { registerMenuItemLabel } from "./MenuItemMetadata.ts";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export interface MenuItemProps extends useRender.ComponentProps<"div"> {
	/** Whether selecting the item closes the menu. @default true */
	closeOnClick?: boolean;
	/** Overrides the text used to match the item during typeahead navigation. */
	label?: string;
	disabled?: boolean;
}

/** An individual action in the menu. */
export function MenuItem(props: MenuItemProps): JSX.Element {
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
		"onMouseUp",
		"onPointerMove",
	]);
	let itemElement: HTMLElement | undefined;
	let unregisterLabel: (() => void) | undefined;
	onCleanup(() => unregisterLabel?.());

	const handleClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (local.disabled) {
			event.preventDefault();
			return;
		}
		if (callHandler(event, local.onClick)) return;
		if (local.closeOnClick ?? true) context.closeTree(true);
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove)) return;
		context.closeSubmenu(false);
		event.currentTarget.focus({ preventScroll: true });
	};

	const handleFocus: JSX.EventHandler<HTMLDivElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocus)) return;
		context.closeSubmenu(false);
	};

	const handleMouseUp: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (local.disabled || callHandler(event, local.onMouseUp) || !itemElement) return;
		context.activateItemOnMouseUp(event, itemElement);
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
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
				return local.tabIndex ?? -1;
			},
			get ["aria-disabled"]() {
				return local.disabled || undefined;
			},
			onClick: handleClick,
			onFocus: handleFocus,
			onMouseUp: handleMouseUp,
			onPointerMove: handlePointerMove,
		}),
	});

	return <>{element()}</>;
}

export namespace MenuItem {
	export type Props = MenuItemProps;
}
