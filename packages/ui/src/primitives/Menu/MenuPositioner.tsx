import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { InternalBackdrop } from "../internal/overlay/InternalBackdrop.tsx";
import { useOverlayPortalScope } from "../internal/overlay/OverlayPortalContext.tsx";
import {
	createAnchoredPositioner,
	type AnchoredAlign,
	type AnchoredSide,
} from "../internal/positioning/createAnchoredPositioner.ts";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { MenuPositionerContext } from "./MenuPositionerContext.tsx";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export type MenuSide = AnchoredSide;
export type MenuAlign = AnchoredAlign;

export type MenuPositionerProps = Omit<useRender.ComponentProps<"div">, "style"> & {
	/** Preferred side of the anchor on which to place the popup. @default "bottom" */
	side?: MenuSide;
	/** Alignment along the selected side. @default "center" */
	align?: MenuAlign;
	/** Distance between the anchor and popup, in pixels. @default 0 */
	sideOffset?: number;
	/** Additional offset along the alignment axis, in pixels. @default 0 */
	alignOffset?: number;
	/** Disable observing resize and layout-shift changes of the anchor. @default false */
	disableAnchorTracking?: boolean;
	style?: JSX.CSSProperties;
};

/** Positions the menu against its trigger and keeps it inside the viewport. */
export function MenuPositioner(props: MenuPositionerProps): JSX.Element {
	const context = useMenuRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"side",
		"align",
		"sideOffset",
		"alignOffset",
		"disableAnchorTracking",
		"inert",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
		"data-side",
		"data-align",
	]);
	const overlayScope = useOverlayPortalScope();
	let positionerElement: HTMLElement | undefined;
	const positioning = createAnchoredPositioner({
		open: context.present,
		anchor: context.anchorElement,
		positioner: context.positionerElement,
		side: () => local.side ?? (context.isSubmenu ? "right" : "bottom"),
		align: () => local.align ?? (context.isSubmenu ? "start" : "center"),
		sideOffset: () => local.sideOffset ?? 0,
		alignOffset: () => local.alignOffset ?? 0,
		strategy: () => "absolute",
		collisionBoundary: () => overlayScope?.collisionBoundary(),
		disableAnchorTracking: () => local.disableAnchorTracking ?? false,
	});
	const backdropCutout = () => {
		if (context.kind !== "menu") return undefined;
		const positionedRect = positioning.anchorRect();
		if (positionedRect) return positionedRect;
		const trigger = context.triggerElement();
		return trigger ? DOMRect.fromRect(trigger.getBoundingClientRect()) : undefined;
	};

	onCleanup(() => {
		if (context.positionerElement() === positionerElement) {
			context.setPositionerElement(undefined);
		}
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			positionerElement = element;
			context.setPositionerElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			getOpenTransitionStateProps({
				open: context.open,
				present: context.present,
				status: context.transitionStatus,
			}),
			{
				role: "presentation" as const,
				get ["data-side"]() {
					return positioning.side();
				},
				get ["data-align"]() {
					return positioning.align();
				},
				get inert() {
					return context.open() ? local.inert : true;
				},
				get style(): JSX.CSSProperties {
					return {
						...local.style,
						position: "absolute",
						left: "0",
						top: "0",
						transform: `translate(${positioning.x()}px, ${positioning.y()}px)`,
						visibility: positioning.positioned() ? "visible" : "hidden",
						"will-change":
							(positionerElement?.ownerDocument.defaultView?.devicePixelRatio ?? 1) >= 1.5
								? "transform"
								: undefined,
					};
				},
			},
		),
	});

	return (
		<MenuPositionerContext.Provider value={{ side: positioning.side, align: positioning.align }}>
			<Show when={context.present() && !context.isSubmenu}>
				<InternalBackdrop
					inert={!context.open()}
					cutout={backdropCutout()}
					onElementChange={context.setInternalBackdropElement}
				/>
			</Show>
			{element()}
		</MenuPositionerContext.Provider>
	);
}

export namespace MenuPositioner {
	export type Props = MenuPositionerProps;
	export type Side = MenuSide;
	export type Align = MenuAlign;
}
