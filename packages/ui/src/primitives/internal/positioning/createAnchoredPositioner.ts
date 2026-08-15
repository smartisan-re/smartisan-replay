import {
	arrow as arrowMiddleware,
	autoUpdate,
	computePosition,
	flip,
	offset,
	shift,
	type Placement,
	type ReferenceElement,
	type Strategy,
} from "@floating-ui/dom";
import { batch, createEffect, createSignal, onCleanup, type Accessor, type JSX } from "solid-js";

export type AnchoredSide = "top" | "right" | "bottom" | "left";
export type AnchoredAlign = "start" | "center" | "end";

export interface CreateAnchoredPositionerOptions {
	open: Accessor<boolean>;
	anchor: Accessor<ReferenceElement | undefined>;
	positioner: Accessor<HTMLElement | undefined>;
	side: Accessor<AnchoredSide>;
	align: Accessor<AnchoredAlign>;
	sideOffset: Accessor<number>;
	alignOffset: Accessor<number>;
	arrow?: Accessor<HTMLElement | undefined>;
	collisionPadding?: number;
	arrowPadding?: number;
	strategy?: Accessor<Strategy>;
	collisionBoundary?: Accessor<Element | undefined>;
	disableAnchorTracking?: Accessor<boolean>;
}

export interface AnchoredPositionerState {
	x: Accessor<number>;
	y: Accessor<number>;
	positioned: Accessor<boolean>;
	side: Accessor<AnchoredSide>;
	align: Accessor<AnchoredAlign>;
	anchorRect: Accessor<DOMRect | undefined>;
	arrowStyle: Accessor<JSX.CSSProperties>;
}

function toPlacement(side: AnchoredSide, align: AnchoredAlign): Placement {
	return align === "center" ? side : `${side}-${align}`;
}

function placementSide(placement: Placement): AnchoredSide {
	return placement.split("-")[0] as AnchoredSide;
}

function placementAlign(placement: Placement): AnchoredAlign {
	return (placement.split("-")[1] as AnchoredAlign | undefined) ?? "center";
}

function roundByDpr(element: HTMLElement, value: number): number {
	const dpr = element.ownerDocument.defaultView?.devicePixelRatio ?? 1;
	return Math.round(value * dpr) / dpr;
}

function equalStyles(previous: JSX.CSSProperties, next: JSX.CSSProperties): boolean {
	const previousEntries = Object.entries(previous);
	const nextEntries = Object.entries(next);
	return (
		previousEntries.length === nextEntries.length &&
		previousEntries.every(
			([property, value]) => next[property as keyof JSX.CSSProperties] === value,
		)
	);
}

function getArrowStyle(options: {
	side: AnchoredSide;
	x: number | undefined;
	y: number | undefined;
	element: HTMLElement | undefined;
}): JSX.CSSProperties {
	const { side, x, y, element } = options;
	const style: JSX.CSSProperties = {
		position: "absolute",
		left: x === undefined ? undefined : `${x}px`,
		top: y === undefined ? undefined : `${y}px`,
	};
	if (!element) return style;

	const rect = element.getBoundingClientRect();
	const staticSide = {
		top: "bottom",
		right: "left",
		bottom: "top",
		left: "right",
	}[side] as AnchoredSide;
	style[staticSide] = `${-(side === "top" || side === "bottom" ? rect.height : rect.width) / 2}px`;
	return style;
}

/** Keeps a floating element positioned against an element or virtual anchor. */
export function createAnchoredPositioner(
	options: CreateAnchoredPositionerOptions,
): AnchoredPositionerState {
	const [x, setX] = createSignal(0);
	const [y, setY] = createSignal(0);
	const [positioned, setPositioned] = createSignal(false);
	const [side, setSide] = createSignal<AnchoredSide>(options.side());
	const [align, setAlign] = createSignal<AnchoredAlign>(options.align());
	const [anchorRect, setAnchorRect] = createSignal<DOMRect>();
	const [arrowStyle, setArrowStyle] = createSignal<JSX.CSSProperties>(
		{ position: "absolute" },
		{ equals: equalStyles },
	);
	let updateVersion = 0;

	createEffect(() => {
		const anchor = options.anchor();
		const positioner = options.positioner();
		const arrow = options.arrow?.();
		const isOpen = options.open();
		const placement = toPlacement(options.side(), options.align());
		const sideOffset = options.sideOffset();
		const alignOffset = options.alignOffset();
		const strategy = options.strategy?.() ?? "absolute";
		const collisionBoundary = options.collisionBoundary?.();

		if (!isOpen || !anchor || !positioner) {
			setPositioned(false);
			setSide(options.side());
			setAlign(options.align());
			setAnchorRect(undefined);
			return;
		}

		setPositioned(false);
		let active = true;
		const update = async () => {
			const currentVersion = ++updateVersion;
			const result = await computePosition(anchor, positioner, {
				placement,
				strategy,
				middleware: [
					offset({ mainAxis: sideOffset, crossAxis: alignOffset }),
					flip({ boundary: collisionBoundary, padding: options.collisionPadding ?? 5 }),
					shift({
						boundary: collisionBoundary,
						padding: options.collisionPadding ?? 5,
						crossAxis: true,
					}),
					arrow
						? arrowMiddleware({ element: arrow, padding: options.arrowPadding ?? 5 })
						: undefined,
				],
			});
			if (!active || currentVersion !== updateVersion || !options.open()) return;

			batch(() => {
				setX(roundByDpr(positioner, result.x));
				setY(roundByDpr(positioner, result.y));
				setSide(placementSide(result.placement));
				setAlign(placementAlign(result.placement));
				setAnchorRect(DOMRect.fromRect(anchor.getBoundingClientRect()));
				setArrowStyle(
					getArrowStyle({
						side: placementSide(result.placement),
						x: result.middlewareData.arrow?.x,
						y: result.middlewareData.arrow?.y,
						element: arrow,
					}),
				);
				setPositioned(true);
			});
		};

		const cleanup = autoUpdate(anchor, positioner, update, {
			elementResize: !options.disableAnchorTracking?.(),
			layoutShift: !options.disableAnchorTracking?.(),
		});

		onCleanup(() => {
			active = false;
			updateVersion += 1;
			cleanup();
		});
	});

	return { x, y, positioned, side, align, anchorRect, arrowStyle };
}
