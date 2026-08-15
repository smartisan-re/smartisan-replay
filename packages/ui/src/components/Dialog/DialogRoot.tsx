import clsx from "clsx";
import { For, type JSX, mergeProps, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { Dialog as PrimitiveDialog } from "../../primitives/Dialog/index.ts";
import { createForwardedProps } from "../Window/createForwardedProps.ts";
import classes from "./index.module.scss";

type DataAttributes = {
	[Name in `data-${string}`]?: string | number | boolean | null | undefined;
};

type WithoutChildren<Props> = Omit<Props, "children"> & DataAttributes;

type DialogHeaderProps = Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> &
	DataAttributes & {
		/** Creates context-dependent primitive parts after Dialog.Root provides its context. */
		children: () => JSX.Element;
	};

export type DialogActionProps = Omit<useRender.ComponentProps<"button">, "children"> &
	DataAttributes;

export interface DialogAction {
	props?: DialogActionProps;
	children: JSX.Element;
}

export type DialogActions =
	| readonly [DialogAction]
	| readonly [DialogAction, DialogAction]
	| readonly [DialogAction, DialogAction, DialogAction];

interface DialogRootCommonProps extends Omit<PrimitiveDialog.Root.Props, "children"> {
	children?: JSX.Element;

	portalProps?: WithoutChildren<PrimitiveDialog.Portal.Props>;
	backdropProps?: WithoutChildren<PrimitiveDialog.Backdrop.Props>;
	viewportProps?: WithoutChildren<PrimitiveDialog.Viewport.Props>;
	popupProps?: WithoutChildren<PrimitiveDialog.Popup.Props>;
	bodyProps?: WithoutChildren<JSX.HTMLAttributes<HTMLDivElement>>;
	actionsProps?: WithoutChildren<JSX.HTMLAttributes<HTMLDivElement>>;
}

interface DialogRootWithChromeProps {
	withChrome: true;
	headerProps: DialogHeaderProps;
	actions: DialogActions;
}

interface DialogRootWithoutChromeProps {
	withChrome?: false;
	headerProps?: never;
	actions?: never;
}

export type DialogRootProps = DialogRootCommonProps &
	(DialogRootWithChromeProps | DialogRootWithoutChromeProps);

interface DialogActionButtonProps {
	action: DialogAction;
}

function DialogActionButton(props: DialogActionButtonProps): JSX.Element {
	const forwardedProps = createForwardedProps(() => props.action.props ?? {});
	const [local, others] = splitProps(forwardedProps, ["class", "ref", "render"]);

	const element = useRender<"button">({
		get render() {
			const render = local.render;
			if (typeof render !== "function") return render ?? "button";

			return (renderProps: JSX.ButtonHTMLAttributes<HTMLButtonElement>) =>
				render(
					mergeProps(renderProps, {
						get children() {
							return props.action.children;
						},
					}),
				);
		},
		get class() {
			return clsx(classes.action, local.class);
		},
		ref: local.ref,
		get children() {
			return props.action.children;
		},
		props: mergeProps(others, { "data-dialog-action": "" }),
	});

	return <>{element()}</>;
}

/** A fixed, styled dialog composition built on the unstyled Dialog primitive. */
export function DialogRoot(props: DialogRootProps): JSX.Element {
	const merged = mergeProps(
		{
			portalProps: {} as NonNullable<DialogRootProps["portalProps"]>,
			backdropProps: {} as NonNullable<DialogRootProps["backdropProps"]>,
			viewportProps: {} as NonNullable<DialogRootProps["viewportProps"]>,
			popupProps: {} as NonNullable<DialogRootProps["popupProps"]>,
			headerProps: {} as NonNullable<DialogRootProps["headerProps"]>,
			bodyProps: {} as NonNullable<DialogRootProps["bodyProps"]>,
			actionsProps: {} as NonNullable<DialogRootProps["actionsProps"]>,
		},
		props,
	);
	const [local, rootProps] = splitProps(merged, [
		"children",
		"actions",
		"withChrome",
		"portalProps",
		"backdropProps",
		"viewportProps",
		"popupProps",
		"headerProps",
		"bodyProps",
		"actionsProps",
	]);

	const actions = () => local.actions ?? [];

	const portalProps = createForwardedProps(() => local.portalProps);
	const backdropProps = createForwardedProps(() => local.backdropProps);
	const viewportProps = createForwardedProps(() => local.viewportProps);
	const popupProps = createForwardedProps(() => local.popupProps);
	const headerProps = createForwardedProps(() => local.headerProps);
	const bodyProps = createForwardedProps(() => local.bodyProps);
	const actionsProps = createForwardedProps(() => local.actionsProps);

	const [portalLocal, portalOthers] = splitProps(portalProps, ["class"]);
	const [backdropLocal, backdropOthers] = splitProps(backdropProps, ["class"]);
	const [viewportLocal, viewportOthers] = splitProps(viewportProps, ["class"]);
	const [popupLocal, popupOthers] = splitProps(popupProps, ["class"]);
	const [headerLocal, headerOthers] = splitProps(headerProps, ["class", "children"]);
	const [bodyLocal, bodyOthers] = splitProps(bodyProps, ["class"]);
	const [actionsLocal, actionsOthers] = splitProps(actionsProps, ["class"]);

	return (
		<PrimitiveDialog.Root {...rootProps}>
			<PrimitiveDialog.Portal {...portalOthers} class={portalLocal.class}>
				<PrimitiveDialog.Backdrop
					{...backdropOthers}
					class={clsx(classes.backdrop, backdropLocal.class)}
				/>
				<PrimitiveDialog.Viewport
					{...viewportOthers}
					class={clsx(classes.viewport, viewportLocal.class)}
				>
					<PrimitiveDialog.Popup
						{...popupOthers}
						class={clsx(classes.popup, popupLocal.class)}
						data-dialog-with-chrome={local.withChrome ? "" : undefined}
					>
						<div class={clsx(classes.popupInner)}>
							<Show when={local.withChrome}>
								<div {...headerOthers} class={clsx(classes.header, headerLocal.class)}>
									{headerLocal.children()}
								</div>
							</Show>

							<div {...bodyOthers} class={clsx(classes.body, bodyLocal.class)}>
								{local.children}
							</div>

							<Show when={local.withChrome}>
								<div {...actionsOthers} class={clsx(classes.actions, actionsLocal.class)}>
									<For each={actions()}>{(action) => <DialogActionButton action={action} />}</For>
								</div>
							</Show>
						</div>
					</PrimitiveDialog.Popup>
				</PrimitiveDialog.Viewport>
			</PrimitiveDialog.Portal>
		</PrimitiveDialog.Root>
	);
}

export namespace DialogRoot {
	export type Props = DialogRootProps;
	export type Action = DialogAction;
	export type Actions = DialogActions;
}
