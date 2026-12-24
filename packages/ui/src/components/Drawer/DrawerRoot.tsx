import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { Drawer as PrimitiveDrawer } from "../../primitives/Drawer/index.ts";
import { createForwardedProps } from "../Window/createForwardedProps.ts";
import classes from "./index.module.scss";

type DataAttributes = {
	[Name in `data-${string}`]?: string | number | boolean | null | undefined;
};

type WithoutChildren<Props> = Omit<Props, "children"> & DataAttributes;

export interface DrawerRootProps extends Omit<
	PrimitiveDrawer.Root.Props,
	"children" | "swipeDirection"
> {
	children?: JSX.Element;

	portalProps?: WithoutChildren<PrimitiveDrawer.Portal.Props>;
	backdropProps?: WithoutChildren<PrimitiveDrawer.Backdrop.Props>;
	viewportProps?: WithoutChildren<PrimitiveDrawer.Viewport.Props>;
	popupProps?: WithoutChildren<PrimitiveDrawer.Popup.Props>;
}

/** A fixed, bottom-only, full-screen drawer composition matching Smartisan activity transitions. */
export function DrawerRoot(props: DrawerRootProps): JSX.Element {
	const merged = mergeProps(
		{
			portalProps: {} as NonNullable<DrawerRootProps["portalProps"]>,
			backdropProps: {} as NonNullable<DrawerRootProps["backdropProps"]>,
			viewportProps: {} as NonNullable<DrawerRootProps["viewportProps"]>,
			popupProps: {} as NonNullable<DrawerRootProps["popupProps"]>,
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

	const [portalLocal, portalOthers] = splitProps(portalProps, ["class"]);
	const [backdropLocal, backdropOthers] = splitProps(backdropProps, ["class"]);
	const [viewportLocal, viewportOthers] = splitProps(viewportProps, ["class"]);
	const [popupLocal, popupOthers] = splitProps(popupProps, ["class"]);

	return (
		<PrimitiveDrawer.Root {...rootProps} swipeDirection="down">
			<PrimitiveDrawer.Portal {...portalOthers} class={portalLocal.class}>
				<PrimitiveDrawer.Backdrop
					{...backdropOthers}
					class={clsx(classes.backdrop, backdropLocal.class)}
				/>
				<PrimitiveDrawer.Viewport
					{...viewportOthers}
					class={clsx(classes.viewport, viewportLocal.class)}
				>
					<PrimitiveDrawer.Popup {...popupOthers} class={clsx(classes.popup, popupLocal.class)}>
						{local.children}
					</PrimitiveDrawer.Popup>
				</PrimitiveDrawer.Viewport>
			</PrimitiveDrawer.Portal>
		</PrimitiveDrawer.Root>
	);
}

export namespace DrawerRoot {
	export type Props = DrawerRootProps;
}
