import clsx from "clsx";
import { type JSX, mergeProps, Show, splitProps } from "solid-js";
import type { WindowRootProps } from "../../primitives/Window/WindowRoot.tsx";
import { WindowTopLayer } from "../../primitives/Window/WindowTopLayer.tsx";
import { createForwardedProps } from "./createForwardedProps.ts";
import resourceClasses from "./resource.module.scss";
import { WindowBar, type WindowBarProps } from "./WindowBar.tsx";
import { WindowContent, type WindowContentProps } from "./WindowContent.tsx";
import { WindowOverlayScope, type WindowOverlayScopeProps } from "./WindowOverlayScope.tsx";
import { WindowPopup, type WindowPopupProps } from "./WindowPopup.tsx";
import { WindowPortal } from "./WindowPortal.tsx";
import { WindowPositioner, type WindowPositionerProps } from "./WindowPositioner.tsx";
import { WindowResizer, type WindowResizerProps } from "./WindowResizer.tsx";
import { WindowRoot } from "./WindowRoot.tsx";
import { WindowViewport, type WindowViewportProps } from "./WindowViewport.tsx";

export interface WindowProps extends Omit<WindowRootProps, "children">, WindowBarProps {
	children?: JSX.Element;
	withBar?: boolean;
	withResizer?: boolean;
	positionerProps?: Omit<WindowPositionerProps, "children">;
	popupProps?: Omit<WindowPopupProps, "children">;
	contentProps?: Omit<WindowContentProps, "children">;
	overlayScopeProps?: Omit<WindowOverlayScopeProps, "children">;
	viewportProps?: Omit<WindowViewportProps, "children">;
	resizerProps?: Omit<WindowResizerProps, "children">;
}

/** A complete Smartisan window assembled from the unstyled Window primitives. */
export function Window(props: WindowProps): JSX.Element {
	const merged = mergeProps(
		{
			withBar: true,
			withResizer: true,
			positionerProps: {} as NonNullable<WindowProps["positionerProps"]>,
			popupProps: {} as NonNullable<WindowProps["popupProps"]>,
			contentProps: {} as NonNullable<WindowProps["contentProps"]>,
			overlayScopeProps: {} as NonNullable<WindowProps["overlayScopeProps"]>,
			viewportProps: {} as NonNullable<WindowProps["viewportProps"]>,
			resizerProps: {} as NonNullable<WindowProps["resizerProps"]>,
		},
		props,
	);
	const [local, rootProps] = splitProps(merged, [
		"children",
		"withBar",
		"withResizer",
		"positionerProps",
		"popupProps",
		"contentProps",
		"overlayScopeProps",
		"viewportProps",
		"resizerProps",
		"barProps",
		"barContentProps",
		"dragRegionProps",
		"title",
		"titleProps",
		"withReturnButton",
		"returnButtonProps",
		"withPinButton",
		"pinButtonProps",
		"withMoreButton",
		"moreButtonProps",
		"withSeparator",
		"separatorProps",
		"withMinimizeButton",
		"minimizeButtonProps",
		"withMaximizeButton",
		"maximizeButtonProps",
		"withCloseButton",
		"closeButtonProps",
	]);
	const positionerProps = createForwardedProps(() => local.positionerProps);
	const popupProps = createForwardedProps(() => local.popupProps);
	const contentProps = createForwardedProps(() => local.contentProps);
	const overlayScopeProps = createForwardedProps(() => local.overlayScopeProps);
	const viewportProps = createForwardedProps(() => local.viewportProps);
	const resizerProps = createForwardedProps(() => local.resizerProps);

	return (
		<WindowRoot {...rootProps}>
			<WindowPortal>
				<WindowPositioner {...positionerProps}>
					<WindowPopup {...popupProps}>
						<Show when={local.withBar}>
							<WindowBar
								barProps={local.barProps}
								barContentProps={local.barContentProps}
								dragRegionProps={local.dragRegionProps}
								title={local.title}
								titleProps={local.titleProps}
								withReturnButton={local.withReturnButton}
								returnButtonProps={local.returnButtonProps}
								withPinButton={local.withPinButton}
								pinButtonProps={local.pinButtonProps}
								withMoreButton={local.withMoreButton}
								moreButtonProps={local.moreButtonProps}
								withSeparator={local.withSeparator}
								separatorProps={local.separatorProps}
								withMinimizeButton={local.withMinimizeButton}
								minimizeButtonProps={local.minimizeButtonProps}
								withMaximizeButton={local.withMaximizeButton}
								maximizeButtonProps={local.maximizeButtonProps}
								withCloseButton={local.withCloseButton}
								closeButtonProps={local.closeButtonProps}
							/>
						</Show>
						<WindowContent
							{...contentProps}
							class={clsx(resourceClasses.revone_captionview_content, contentProps.class)}
						>
							<WindowOverlayScope {...overlayScopeProps}>
								<WindowViewport {...viewportProps}>{local.children}</WindowViewport>
							</WindowOverlayScope>
							<WindowTopLayer />
						</WindowContent>
						<Show when={local.withResizer}>
							<WindowResizer {...resizerProps} />
						</Show>
					</WindowPopup>
				</WindowPositioner>
			</WindowPortal>
		</WindowRoot>
	);
}

export namespace Window {
	export type Props = WindowProps;
}
