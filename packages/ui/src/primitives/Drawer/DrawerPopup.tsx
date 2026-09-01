import { createEffect, type JSX, onCleanup, splitProps } from "solid-js";
import { DialogPopupImpl, type DialogPopupProps } from "../Dialog/DialogPopup.tsx";
import { useDialogRootContext } from "../Dialog/DialogRootContext.tsx";
import { useDrawerRootContext } from "./DrawerRootContext.tsx";

export interface DrawerPopupProps extends DialogPopupProps {}

/** The accessible container for the drawer contents. */
export function DrawerPopup(props: DrawerPopupProps): JSX.Element {
	const context = useDrawerRootContext();
	const dialog = useDialogRootContext();
	const [local, others] = splitProps(props, ["style", "data-swipe-direction"]);

	createEffect(() => {
		if (!dialog.present()) {
			context.setPopupHeight(0);
			return;
		}
		const popup = dialog.popupElement();
		if (!popup) return;

		const measure = () => context.setPopupHeight(popup.offsetHeight);
		measure();
		if (typeof ResizeObserver !== "function") return;
		const observer = new ResizeObserver(measure);
		observer.observe(popup);
		onCleanup(() => observer.disconnect());
	});

	onCleanup(() => context.setPopupHeight(0));

	return (
		<DialogPopupImpl
			{...others}
			defaultInitialFocus="popup"
			data-swipe-direction={context.swipeDirection()}
			style={mergePopupStyle(
				context.getSwipeVisualState(),
				context.popupHeight(),
				dialog.transitionStatus() === "ending",
				local.style,
			)}
		/>
	);
}

function mergePopupStyle(
	state: ReturnType<ReturnType<typeof useDrawerRootContext>["getSwipeVisualState"]>,
	popupHeight: number,
	ending: boolean,
	style: JSX.CSSProperties | string | undefined,
): JSX.CSSProperties | string {
	const height = ending && popupHeight > 0 ? `${popupHeight}px` : undefined;
	const base =
		`--drawer-swipe-movement-x:${state.movementX};` +
		`--drawer-swipe-movement-y:${state.movementY};` +
		`--drawer-swipe-progress:${state.progress};` +
		`--drawer-swipe-strength:${state.strength};` +
		(height ? `--drawer-height:${height};` : "");
	return typeof style === "string"
		? `${base}${style}`
		: {
				"--drawer-swipe-movement-x": state.movementX,
				"--drawer-swipe-movement-y": state.movementY,
				"--drawer-swipe-progress": state.progress,
				"--drawer-swipe-strength": state.strength,
				"--drawer-height": height,
				...style,
			};
}

export namespace DrawerPopup {
	export type Props = DrawerPopupProps;
}
