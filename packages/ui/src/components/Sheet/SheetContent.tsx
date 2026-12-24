import type { JSX } from "solid-js";
import { Dialog } from "../Dialog/index.ts";
import { Drawer } from "../Drawer/index.ts";
import { useSheetRootContext } from "./SheetRootContext.tsx";

export interface SheetContentProps extends Dialog.Content.Props {}

export function SheetContent(props: SheetContentProps): JSX.Element {
	const mode = useSheetRootContext();
	return mode === "drawer" ? <Drawer.Content {...props} /> : <Dialog.Content {...props} />;
}

export namespace SheetContent {
	export type Props = SheetContentProps;
}
