import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, Show, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useOptionalWindowManagerContext } from "./WindowManagerContext.tsx";
import { useOptionalWindowMountScopeContext } from "./WindowMountScopeContext.tsx";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPositionerProps extends useRender.ComponentProps<"div"> {}

/** Positions and sizes the window without applying visual styling. */
export function WindowPositioner(props: WindowPositionerProps): JSX.Element {
	const context = useWindowRootContext();
	const manager = useOptionalWindowManagerContext();
	const mountScope = useOptionalWindowMountScopeContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "style"]);
	let positionerElement: HTMLElement | undefined;
	let fullscreenContentInsets = { left: 0, top: 0, right: 0, bottom: 0 };
	const unregisterFullscreenPreparation = context.registerFullscreenPreparation(() => {
		const viewport = context.viewportElement();
		if (!positionerElement || !viewport) {
			fullscreenContentInsets = { left: 0, top: 0, right: 0, bottom: 0 };
			return;
		}
		const positionerRect = positionerElement.getBoundingClientRect();
		const viewportRect = viewport.getBoundingClientRect();
		fullscreenContentInsets = {
			left: viewportRect.left - positionerRect.left,
			top: viewportRect.top - positionerRect.top,
			right: positionerRect.right - viewportRect.right,
			bottom: positionerRect.bottom - viewportRect.bottom,
		};
	});

	const mountRect = () => {
		const mount = mountScope?.container ?? manager?.stageElement();
		return mount instanceof Element ? mount.getBoundingClientRect() : undefined;
	};
	const boundaryGeometry = () => {
		const fullscreen = context.renderedPresentation() === "fullscreen";
		const boundary = fullscreen
			? manager?.stageRect()
			: context.renderedPlacement() === "maximized"
				? (manager?.workAreaRect() ?? manager?.stageRect())
				: undefined;
		if (!boundary) return undefined;
		const origin = mountRect();
		const insets = fullscreen ? fullscreenContentInsets : undefined;
		return {
			x: boundary.left - (origin?.left ?? 0) - (insets?.left ?? 0),
			y: boundary.top - (origin?.top ?? 0) - (insets?.top ?? 0),
			inline: boundary.width + (insets?.left ?? 0) + (insets?.right ?? 0),
			block: boundary.height + (insets?.top ?? 0) + (insets?.bottom ?? 0),
		};
	};
	const layoutGeometry = () =>
		boundaryGeometry() ?? {
			x: context.position().x,
			y: context.position().y,
			inline: context.size().inline,
			block: context.size().block,
		};
	const visualGeometry = () => {
		const layout = layoutGeometry();
		if (context.renderedVisibility() !== "minimized") {
			return { ...layout, scale: 1 };
		}

		const anchor = manager?.minimizeAnchor(context.id);
		if (!anchor) return { ...layout, scale: 1 };
		const rect = anchor.getBoundingClientRect();
		const origin = mountRect();
		const scale = Math.max(
			0,
			Math.min(
				layout.inline > 0 ? rect.width / layout.inline : 0,
				layout.block > 0 ? rect.height / layout.block : 0,
			),
		);
		return {
			...layout,
			x: rect.left - (origin?.left ?? 0) + (rect.width - layout.inline * scale) / 2,
			y: rect.top - (origin?.top ?? 0) + (rect.height - layout.block * scale) / 2,
			scale,
		};
	};
	type VisualGeometry = ReturnType<typeof visualGeometry>;
	const geometryTransform = (geometry: VisualGeometry) =>
		`translate3d(${geometry.x}px, ${geometry.y}px, 0)${geometry.scale === 1 ? "" : ` scale(${geometry.scale})`}`;
	onCleanup(() => {
		if (context.positionerElement() === positionerElement) {
			context.setPositionerElement(undefined);
		}
		unregisterFullscreenPreparation();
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
		props: mergeProps(others, {
			get inert() {
				return (
					context.visibility() === "minimized" || manager?.isWindowInert(context.id) || undefined
				);
			},
			get ["aria-hidden"]() {
				return context.visibility() === "minimized" || undefined;
			},
			get ["data-active"]() {
				return context.active() ? "" : undefined;
			},
			get ["data-placement"]() {
				return context.placement();
			},
			get ["data-visibility"]() {
				return context.visibility();
			},
			get ["data-presentation"]() {
				return context.presentation();
			},
			get ["data-transitioning"]() {
				return context.transitioningAxes().size > 0 ? "" : undefined;
			},
			get ["data-placement-transitioning"]() {
				return context.transitioningAxes().has("placement") ? "" : undefined;
			},
			get ["data-visibility-transitioning"]() {
				return context.transitioningAxes().has("visibility") ? "" : undefined;
			},
			get ["data-presentation-transitioning"]() {
				return context.transitioningAxes().has("presentation") ? "" : undefined;
			},
			get ["data-window-inert"]() {
				return manager?.isWindowInert(context.id) ? "" : undefined;
			},
			get style(): JSX.CSSProperties | string {
				const current = visualGeometry();
				const layer =
					context.presentation() === "fullscreen"
						? (manager?.fullscreenLayer() ?? context.layer())
						: context.layer();
				const internal = `position:absolute;inline-size:${current.inline}px;block-size:${current.block}px;transform:${geometryTransform(current)};transform-origin:0 0;${layer === undefined ? "" : `z-index:${layer};`}`;
				if (typeof local.style === "string") {
					return `${local.style};${internal}`;
				}
				return {
					...local.style,
					position: "absolute",
					"inline-size": `${current.inline}px`,
					"block-size": `${current.block}px`,
					transform: geometryTransform(current),
					"transform-origin": "0 0",
					...(layer === undefined ? {} : { "z-index": layer }),
				};
			},
		}),
	});

	return <Show when={context.open()}>{element()}</Show>;
}

export namespace WindowPositioner {
	export type Props = WindowPositionerProps;
}
