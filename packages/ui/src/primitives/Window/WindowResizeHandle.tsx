import { batch, type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export type WindowResizeEdge = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";

interface ResizeSnapshot {
	pointerId: number;
	startClientX: number;
	startClientY: number;
	startX: number;
	startY: number;
	startInlineSize: number;
	startBlockSize: number;
	edge: WindowResizeEdge;
	ownerDocument: Document;
}

export interface WindowResizeHandleProps extends useRender.ComponentProps<"div"> {
	edge: WindowResizeEdge;
}

/** An unstyled resize handle for one edge or corner of a window. */
export function WindowResizeHandle(props: WindowResizeHandleProps): JSX.Element {
	const context = useWindowRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"edge",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onLostPointerCapture",
	]);

	let resize: ResizeSnapshot | undefined;

	const constrainSize = (
		inlineSize: number,
		blockSize: number,
		mainAxis: "inline" | "block" | "both",
	) => {
		const aspectRatio = context.aspectRatio();
		const minInlineSize = context.minInlineSize();
		const minBlockSize = context.minBlockSize();
		if (aspectRatio === undefined) {
			return {
				inline: Math.max(inlineSize, minInlineSize),
				block: Math.max(blockSize, minBlockSize),
			};
		}
		if (mainAxis === "inline") {
			const inline = Math.max(inlineSize, minInlineSize, minBlockSize * aspectRatio);
			return { inline, block: inline / aspectRatio };
		}
		if (mainAxis === "block") {
			const block = Math.max(blockSize, minBlockSize, minInlineSize / aspectRatio);
			return { inline: block * aspectRatio, block };
		}

		const byInline = { inline: inlineSize, block: inlineSize / aspectRatio };
		const byBlock = { inline: blockSize * aspectRatio, block: blockSize };
		const candidate = byInline.block <= blockSize ? byInline : byBlock;
		const minInline = Math.max(minInlineSize, minBlockSize * aspectRatio);
		const minBlock = Math.max(minBlockSize, minInlineSize / aspectRatio);
		return candidate.inline < minInline || candidate.block < minBlock
			? { inline: minInline, block: minBlock }
			: candidate;
	};

	const mainAxis = (edge: WindowResizeEdge): "inline" | "block" | "both" =>
		edge === "n" || edge === "s" ? "block" : edge === "e" || edge === "w" ? "inline" : "both";

	const handlePointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (
			event.button !== 0 ||
			context.visibility() !== "visible" ||
			context.presentation() !== "windowed" ||
			context.placement() !== "normal"
		) {
			return;
		}
		event.preventDefault();
		event.stopPropagation();
		event.currentTarget.setPointerCapture(event.pointerId);

		const size = context.size();
		const position = context.position();
		const constrained = constrainSize(size.inline, size.block, mainAxis(local.edge));
		const anchorX = local.edge.includes("w") ? position.x + size.inline : position.x;
		const anchorY = local.edge.includes("n") ? position.y + size.block : position.y;
		const startX = local.edge.includes("w") ? anchorX - constrained.inline : anchorX;
		const startY = local.edge.includes("n") ? anchorY - constrained.block : anchorY;

		resize = {
			pointerId: event.pointerId,
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX,
			startY,
			startInlineSize: constrained.inline,
			startBlockSize: constrained.block,
			edge: local.edge,
			ownerDocument: event.currentTarget.ownerDocument,
		};
		resize.ownerDocument.documentElement.dataset.windowResizing = local.edge;
		context.popupElement()?.focus({ preventScroll: true });

		batch(() => {
			context.setSize(constrained);
			context.setPosition({ x: startX, y: startY });
		});
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerMove);
		if (!resize || resize.pointerId !== event.pointerId) return;
		const deltaX = event.clientX - resize.startClientX;
		const deltaY = event.clientY - resize.startClientY;
		const anchorX = resize.edge.includes("w")
			? resize.startX + resize.startInlineSize
			: resize.startX;
		const anchorY = resize.edge.includes("n")
			? resize.startY + resize.startBlockSize
			: resize.startY;
		let inline = resize.startInlineSize;
		let block = resize.startBlockSize;
		if (resize.edge.includes("e")) inline += deltaX;
		else if (resize.edge.includes("w")) inline -= deltaX;
		if (resize.edge.includes("s")) block += deltaY;
		else if (resize.edge.includes("n")) block -= deltaY;
		const constrained = constrainSize(inline, block, mainAxis(resize.edge));
		const edge = resize.edge;

		batch(() => {
			context.setSize(constrained);
			context.setPosition({
				x: edge.includes("w") ? anchorX - constrained.inline : anchorX,
				y: edge.includes("n") ? anchorY - constrained.block : anchorY,
			});
		});
	};

	const endResize = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (!resize || resize.pointerId !== event.pointerId) return;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		delete resize.ownerDocument.documentElement.dataset.windowResizing;
		resize = undefined;
	};
	const handlePointerUp: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerUp);
		endResize(event);
	};
	const handlePointerCancel: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerCancel);
		endResize(event);
	};
	const handleLostPointerCapture: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onLostPointerCapture);
		endResize(event);
	};

	onCleanup(() => {
		if (resize) delete resize.ownerDocument.documentElement.dataset.windowResizing;
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: {
			...others,
			"data-edge": local.edge,
			onPointerDown: handlePointerDown,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerUp,
			onPointerCancel: handlePointerCancel,
			onLostPointerCapture: handleLostPointerCapture,
		} as JSX.HTMLAttributes<HTMLDivElement>,
	});
	return <>{element()}</>;
}

export namespace WindowResizeHandle {
	export type Props = WindowResizeHandleProps;
}
