import { type JSX, splitProps } from "solid-js";
import { DialogBackdrop, type DialogBackdropProps } from "../Dialog/DialogBackdrop.tsx";
import { useDrawerRootContext } from "./DrawerRootContext.tsx";

export interface DrawerBackdropProps extends DialogBackdropProps {}

/** An overlay displayed beneath the drawer popup. */
export function DrawerBackdrop(props: DrawerBackdropProps): JSX.Element {
	const context = useDrawerRootContext();
	const [local, others] = splitProps(props, ["style"]);

	return (
		<DialogBackdrop
			{...others}
			style={
				typeof local.style === "string"
					? `user-select:none;-webkit-user-select:none;--drawer-swipe-progress:${context.getSwipeVisualState().progress};--drawer-swipe-strength:${context.getSwipeVisualState().strength};${local.style}`
					: {
							"user-select": "none",
							"-webkit-user-select": "none",
							"--drawer-swipe-progress": context.getSwipeVisualState().progress,
							"--drawer-swipe-strength": context.getSwipeVisualState().strength,
							...local.style,
						}
			}
		/>
	);
}

export namespace DrawerBackdrop {
	export type Props = DrawerBackdropProps;
}
