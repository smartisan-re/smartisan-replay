import { createSignal, type JSX, Show, splitProps } from "solid-js";
import { Dialog } from "../Dialog/index.ts";
import { Drawer } from "../Drawer/index.ts";
import { createSheetMode } from "./createSheetMode.ts";
import { SheetRootContext } from "./SheetRootContext.tsx";

export interface SheetRootProps extends Dialog.Root.Props {}

/** Uses a drawer below 480 CSS pixels and a dialog in wider query containers. */
export function SheetRoot(props: SheetRootProps): JSX.Element {
	const [local, rootProps] = splitProps(props, ["children", "defaultOpen", "open", "onOpenChange"]);
	const [uncontrolledOpen, setUncontrolledOpen] = createSignal(local.defaultOpen ?? false);
	const open = () => local.open ?? uncontrolledOpen();
	let anchor: HTMLTemplateElement | undefined;
	const mode = createSheetMode(() => anchor);

	function changeOpen(next: boolean) {
		if (local.open === undefined) setUncontrolledOpen(next);
		local.onOpenChange?.(next);
	}

	return (
		<>
			<template ref={anchor} />
			<Show
				when={mode() === "drawer"}
				fallback={
					<Dialog.Root {...rootProps} open={open()} onOpenChange={changeOpen}>
						<SheetRootContext.Provider value="dialog">{local.children}</SheetRootContext.Provider>
					</Dialog.Root>
				}
			>
				<Drawer.Root {...rootProps} open={open()} onOpenChange={changeOpen}>
					<SheetRootContext.Provider value="drawer">{local.children}</SheetRootContext.Provider>
				</Drawer.Root>
			</Show>
		</>
	);
}

export namespace SheetRoot {
	export type Props = SheetRootProps;
}
