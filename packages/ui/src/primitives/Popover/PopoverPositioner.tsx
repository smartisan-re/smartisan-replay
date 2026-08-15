import { mergeRefs } from "@solid-primitives/refs";
import { createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useOverlayPortalScope } from "../internal/overlay/OverlayPortalContext.tsx";
import { createAnchoredPositioner } from "../internal/positioning/createAnchoredPositioner.ts";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import {
	PopoverPositionerContext,
	type PopoverAlign,
	type PopoverPositionerContextValue,
	type PopoverSide,
} from "./PopoverPositionerContext.tsx";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export type PopoverPositionerProps = Omit<useRender.ComponentProps<"div">, "style"> & {
	/**
	 * Preferred side of the trigger on which to place the popup.
	 *
	 * @default "bottom"
	 */
	side?: PopoverSide;

	/**
	 * Alignment along the selected side.
	 *
	 * @default "center"
	 */
	align?: PopoverAlign;

	/**
	 * Distance between the trigger and popup, in pixels.
	 *
	 * @default 0
	 */
	sideOffset?: number;

	/**
	 * Additional offset along the alignment axis, in pixels.
	 *
	 * @default 0
	 */
	alignOffset?: number;

	/**
	 * Whether to disable observing resize and layout-shift changes of the trigger.
	 * Ancestor scroll and resize events are always tracked while the popup is open.
	 *
	 * @default false
	 */
	disableAnchorTracking?: boolean;

	style?: JSX.CSSProperties;
};

/**
 * Positions the popup against its trigger and keeps it inside the viewport.
 */
export function PopoverPositioner(props: PopoverPositionerProps): JSX.Element {
	const context = usePopoverRootContext();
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
	const [arrowElement, setArrowElement] = createSignal<HTMLElement>();
	const overlayScope = useOverlayPortalScope();
	let positionerElement: HTMLElement | undefined;
	const positioning = createAnchoredPositioner({
		open: context.present,
		anchor: context.triggerElement,
		positioner: context.positionerElement,
		side: () => local.side ?? "bottom",
		align: () => local.align ?? "center",
		sideOffset: () => local.sideOffset ?? 0,
		alignOffset: () => local.alignOffset ?? 0,
		arrow: arrowElement,
		strategy: () => "absolute",
		collisionBoundary: () => overlayScope?.collisionBoundary(),
		disableAnchorTracking: () => local.disableAnchorTracking ?? false,
	});

	onCleanup(() => {
		if (context.positionerElement() === positionerElement) {
			context.setPositionerElement(undefined);
		}
	});

	const positionerContext: PopoverPositionerContextValue = {
		side: positioning.side,
		align: positioning.align,
		arrowElement,
		setArrowElement,
		arrowStyle: positioning.arrowStyle,
	};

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
		<PopoverPositionerContext.Provider value={positionerContext}>
			{element()}
		</PopoverPositionerContext.Provider>
	);
}

export namespace PopoverPositioner {
	export type Props = PopoverPositionerProps;
	export type Side = PopoverSide;
	export type Align = PopoverAlign;
}
