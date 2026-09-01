import { createRenderEffect, createSignal, type JSX, onCleanup } from "solid-js";
import { DialogRootImpl, type DialogRootProps } from "../Dialog/DialogRoot.tsx";
import { useDialogRootContext } from "../Dialog/DialogRootContext.tsx";
import { useDrawerProviderContext } from "./DrawerProviderContext.tsx";
import {
	DrawerRootContext,
	type DrawerRootContextValue,
	type DrawerSwipeDirection,
	type DrawerSwipeVisualState,
} from "./DrawerRootContext.tsx";

const restingSwipeState: DrawerSwipeVisualState = {
	movementX: "0px",
	movementY: "0px",
	progress: "0",
	strength: "1",
};

export interface DrawerRootProps extends DialogRootProps {
	/** Whether presses on the backdrop are prevented from closing the drawer. @default false */
	disablePointerDismissal?: boolean;
	/** Direction in which the drawer is swiped to dismiss. @default "down" */
	swipeDirection?: DrawerSwipeDirection;
}

/** Groups all parts of a modal drawer without rendering an element. */
export function DrawerRoot(props: DrawerRootProps): JSX.Element {
	const [popupHeight, setPopupHeight] = createSignal(0);
	let getSwipeVisualState: (() => DrawerSwipeVisualState) | undefined;
	const context: DrawerRootContextValue = {
		swipeDirection: () => props.swipeDirection ?? "down",
		popupHeight,
		setPopupHeight,
		getSwipeVisualState: () => getSwipeVisualState?.() ?? restingSwipeState,
		setSwipeVisualStateGetter(getter) {
			getSwipeVisualState = getter;
		},
	};

	return (
		<DrawerRootContext.Provider value={context}>
			<DialogRootImpl
				defaultOpen={props.defaultOpen}
				open={props.open}
				onOpenChange={props.onOpenChange}
				onOpenChangeComplete={props.onOpenChangeComplete}
				disablePointerDismissal={props.disablePointerDismissal ?? false}
				role="dialog"
			>
				<DrawerProviderReporter />
				{props.children}
			</DialogRootImpl>
		</DrawerRootContext.Provider>
	);
}

function DrawerProviderReporter(): null {
	const provider = useDrawerProviderContext();
	const dialog = useDialogRootContext();
	const drawer = {};

	createRenderEffect(() => {
		provider?.setDrawerOpen(drawer, dialog.open());
	});

	onCleanup(() => {
		provider?.removeDrawer(drawer);
	});

	return null;
}

export namespace DrawerRoot {
	export type Props = DrawerRootProps;
}
