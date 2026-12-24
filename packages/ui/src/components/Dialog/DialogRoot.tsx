import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { Dialog as PrimitiveDialog } from "../../primitives/Dialog/index.ts";
import { createForwardedProps } from "../Window/createForwardedProps.ts";
import classes from "./index.module.scss";

type WithoutChildren<Props> = Omit<Props, "children">;

export interface DialogRootProps extends Omit<PrimitiveDialog.Root.Props, "children"> {
	children?: JSX.Element;
	portalProps?: WithoutChildren<PrimitiveDialog.Portal.Props>;
	backdropProps?: WithoutChildren<PrimitiveDialog.Backdrop.Props>;
	viewportProps?: WithoutChildren<PrimitiveDialog.Viewport.Props>;
	popupProps?: WithoutChildren<PrimitiveDialog.Popup.Props>;
}

/** Composes a Smartisan system dialog without application-specific content chrome. */
export function DialogRoot(props: DialogRootProps): JSX.Element {
	const merged = mergeProps(
		{
			portalProps: {} as NonNullable<DialogRootProps["portalProps"]>,
			backdropProps: {} as NonNullable<DialogRootProps["backdropProps"]>,
			viewportProps: {} as NonNullable<DialogRootProps["viewportProps"]>,
			popupProps: {} as NonNullable<DialogRootProps["popupProps"]>,
		},
		props,
	);
	const [local, rootProps] = splitProps(merged, [
		"children",
		"portalProps",
		"backdropProps",
		"viewportProps",
		"popupProps",
	]);
	const portalProps = createForwardedProps(() => local.portalProps);
	const backdropProps = createForwardedProps(() => local.backdropProps);
	const viewportProps = createForwardedProps(() => local.viewportProps);
	const popupProps = createForwardedProps(() => local.popupProps);
	const [backdropLocal, backdropOthers] = splitProps(backdropProps, ["class"]);
	const [viewportLocal, viewportOthers] = splitProps(viewportProps, ["class"]);
	const [popupLocal, popupOthers] = splitProps(popupProps, ["class"]);

	return (
		<PrimitiveDialog.Root {...rootProps}>
			<PrimitiveDialog.Portal {...portalProps}>
				<PrimitiveDialog.Backdrop
					{...backdropOthers}
					class={clsx(classes.backdrop, backdropLocal.class)}
				/>
				<PrimitiveDialog.Viewport
					{...viewportOthers}
					class={clsx(classes.viewport, viewportLocal.class)}
				>
					<PrimitiveDialog.Popup {...popupOthers} class={clsx(classes.popup, popupLocal.class)}>
						{local.children}
					</PrimitiveDialog.Popup>
				</PrimitiveDialog.Viewport>
			</PrimitiveDialog.Portal>
		</PrimitiveDialog.Root>
	);
}

export namespace DialogRoot {
	export type Props = DialogRootProps;
}
