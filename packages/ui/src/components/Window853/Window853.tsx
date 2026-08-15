import clsx from "clsx";
import { type JSX, mergeProps, Show, splitProps } from "solid-js";
import type { WindowRootProps } from "../../primitives/Window/WindowRoot.tsx";
import { createForwardedProps } from "../Window/createForwardedProps.ts";
import { WindowOverlayScope, type WindowOverlayScopeProps } from "../Window/WindowOverlayScope.tsx";
import { WindowPortal } from "../Window/WindowPortal.tsx";
import { WindowPositioner, type WindowPositionerProps } from "../Window/WindowPositioner.tsx";
import { WindowResizer, type WindowResizerProps } from "../Window/WindowResizer.tsx";
import { WindowRoot } from "../Window/WindowRoot.tsx";
import resourceClasses from "./resource.module.scss";
import { WindowBar, type WindowBarProps } from "./WindowBar.tsx";
import { WindowPopup, type WindowPopupProps } from "./WindowPopup.tsx";
import { WindowViewport, type WindowViewportProps } from "./WindowViewport.tsx";

export interface Window853Props extends Omit<WindowRootProps, "children">, WindowBarProps {
	children?: JSX.Element;
	withBar?: boolean;
	withResizer?: boolean;
	positionerProps?: Omit<WindowPositionerProps, "children">;
	popupProps?: Omit<WindowPopupProps, "children">;
	overlayScopeProps?: Omit<WindowOverlayScopeProps, "children">;
	viewportProps?: Omit<WindowViewportProps, "children">;
	resizerProps?: Omit<WindowResizerProps, "children">;
}

/** A complete Smartisan 8.5.3 window assembled from the unstyled Window primitives. */
export function Window853(props: Window853Props): JSX.Element {
	const merged = mergeProps(
		{
			withBar: true,
			withResizer: true,
			positionerProps: {} as NonNullable<Window853Props["positionerProps"]>,
			popupProps: {} as NonNullable<Window853Props["popupProps"]>,
			overlayScopeProps: {} as NonNullable<Window853Props["overlayScopeProps"]>,
			viewportProps: {} as NonNullable<Window853Props["viewportProps"]>,
			resizerProps: {} as NonNullable<Window853Props["resizerProps"]>,
		},
		props,
	);
	const [local, rootProps] = splitProps(merged, [
		"children",
		"withBar",
		"withResizer",
		"positionerProps",
		"popupProps",
		"overlayScopeProps",
		"viewportProps",
		"resizerProps",
		"barProps",
		"barContentProps",
		"dragRegionProps",
		"title",
		"titleProps",
		"withFullscreenButton",
		"fullscreenButtonProps",
		"withMoreButton",
		"moreButtonProps",
		"withMinimizeButton",
		"minimizeButtonProps",
		"withMaximizeButton",
		"maximizeButtonProps",
		"withCloseButton",
		"closeButtonProps",
	]);
	const positionerProps = createForwardedProps(() => local.positionerProps);
	const popupProps = createForwardedProps(() => local.popupProps);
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
								withFullscreenButton={local.withFullscreenButton}
								fullscreenButtonProps={local.fullscreenButtonProps}
								withMoreButton={local.withMoreButton}
								moreButtonProps={local.moreButtonProps}
								withMinimizeButton={local.withMinimizeButton}
								minimizeButtonProps={local.minimizeButtonProps}
								withMaximizeButton={local.withMaximizeButton}
								maximizeButtonProps={local.maximizeButtonProps}
								withCloseButton={local.withCloseButton}
								closeButtonProps={local.closeButtonProps}
							/>
						</Show>
						<WindowOverlayScope
							{...overlayScopeProps}
							class={clsx(resourceClasses.revone_captionview_content, overlayScopeProps.class)}
						>
							<WindowViewport {...viewportProps}>{local.children}</WindowViewport>
						</WindowOverlayScope>
						<Show when={local.withResizer}>
							<WindowResizer {...resizerProps} />
						</Show>
					</WindowPopup>
				</WindowPositioner>
			</WindowPortal>
		</WindowRoot>
	);
}

export namespace Window853 {
	export type Props = Window853Props;
}
