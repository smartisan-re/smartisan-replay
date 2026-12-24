import { createMemo, type JSX, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { MenuItem, type MenuItemProps } from "./MenuItem.tsx";
import {
	MenuSelectionItemContext,
	useMenuRadioGroupContext,
	useMenuSelectionItemContext,
} from "./MenuSelectionContext.tsx";

export interface MenuRadioItemProps extends Omit<MenuItemProps, "role" | "aria-checked"> {
	/** The string value selected when this item is activated. */
	value: string;
}

/** A menu item that selects one value from its radio group. */
export function MenuRadioItem(props: MenuRadioItemProps): JSX.Element {
	const group = useMenuRadioGroupContext();
	const [local, itemProps] = splitProps(props, [
		"children",
		"value",
		"disabled",
		"closeOnClick",
		"onClick",
	]);
	const checked = createMemo(() => group.value() === local.value);
	const disabled = createMemo(() => group.disabled() || (local.disabled ?? false));

	const handleClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onClick)) return;
		group.setValue(local.value);
	};

	return (
		<MenuSelectionItemContext.Provider value={{ checked, disabled }}>
			<MenuItem
				{...itemProps}
				disabled={disabled()}
				closeOnClick={local.closeOnClick ?? false}
				role="menuitemradio"
				aria-checked={checked()}
				onClick={handleClick}
			>
				{local.children}
			</MenuItem>
		</MenuSelectionItemContext.Provider>
	);
}

export interface MenuRadioItemIndicatorProps extends useRender.ComponentProps<"span"> {
	/** Whether to keep the indicator mounted while the item is unchecked. @default false */
	keepMounted?: boolean;
}

/** An indicator rendered while its radio item is selected. */
export function MenuRadioItemIndicator(props: MenuRadioItemIndicatorProps): JSX.Element {
	const context = useMenuSelectionItemContext("<Menu.RadioItemIndicator>");
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"keepMounted",
		"hidden",
	]);
	const element = useRender({
		get render() {
			return local.render ?? "span";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: {
			...others,
			"aria-hidden": "true",
			get hidden() {
				return local.hidden ?? !context.checked();
			},
		},
	});

	return <Show when={context.checked() || local.keepMounted}>{element()}</Show>;
}

export namespace MenuRadioItem {
	export type Props = MenuRadioItemProps;
}

export namespace MenuRadioItemIndicator {
	export type Props = MenuRadioItemIndicatorProps;
}
