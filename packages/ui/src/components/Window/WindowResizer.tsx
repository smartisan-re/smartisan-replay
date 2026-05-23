import { batch, For } from "solid-js";
import classes from "./WindowResizer.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

type Edge = "n" | "s" | "e" | "w" | "nw" | "ne" | "sw" | "se";
const EDGES: readonly Edge[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

interface DragSnapshot {
	pointerId: number;
	startClientX: number;
	startClientY: number;
	startX: number;
	startY: number;
	startInlineSize: number;
	startBlockSize: number;
	edge: Edge;
}

export interface WindowResizerProps {}

export function WindowResizer(_props: WindowResizerProps) {
	const windowRootContext = useWindowRootContext();

	let drag: DragSnapshot | null = null;

	/**
	 * 当存在 aspectRatio 时，给定主导轴维度，按比例反推从动轴；
	 * 同时遵守最小尺寸约束。返回 snap 后的 { inline, block }。
	 */
	const snapToAspectRatio = (
		inlineSize: number,
		blockSize: number,
		mainAxis: "inline" | "block" | "both",
	): { inline: number; block: number } => {
		const aspectRatio = windowRootContext.aspectRatio();
		const minInlineSize = windowRootContext.minInlineSize;
		const minBlockSize = windowRootContext.minBlockSize;
		if (aspectRatio === undefined) {
			return {
				inline: Math.max(inlineSize, minInlineSize),
				block: Math.max(blockSize, minBlockSize),
			};
		}

		// aspectRatio = inline / block
		if (mainAxis === "inline") {
			const clampedInline = Math.max(inlineSize, minInlineSize, minBlockSize * aspectRatio);
			return { inline: clampedInline, block: clampedInline / aspectRatio };
		}
		if (mainAxis === "block") {
			const clampedBlock = Math.max(blockSize, minBlockSize, minInlineSize / aspectRatio);
			return { inline: clampedBlock * aspectRatio, block: clampedBlock };
		}
		// both: 角拖，按 macOS Shift 逻辑——锚点到光标矩形内的最大符合比例矩形
		const fittedByInline = { inline: inlineSize, block: inlineSize / aspectRatio };
		const fittedByBlock = { inline: blockSize * aspectRatio, block: blockSize };
		const candidate = fittedByInline.block <= blockSize ? fittedByInline : fittedByBlock;
		const minInlineByRatio = Math.max(minInlineSize, minBlockSize * aspectRatio);
		const minBlockByRatio = Math.max(minBlockSize, minInlineSize / aspectRatio);
		if (candidate.inline < minInlineByRatio || candidate.block < minBlockByRatio) {
			return { inline: minInlineByRatio, block: minBlockByRatio };
		}
		return candidate;
	};

	const onPointerDown = (edge: Edge, event: PointerEvent) => {
		if (event.button !== 0) return;
		const element = event.currentTarget as HTMLElement;
		event.preventDefault();
		event.stopPropagation();
		element.setPointerCapture(event.pointerId);

		const { inline, block } = windowRootContext.size();
		const { x, y } = windowRootContext.position();

		// pointerdown 时按当前 edge 的主导轴 snap 到比例，得到基准尺寸
		const mainAxis: "inline" | "block" | "both" =
			edge === "n" || edge === "s" ? "block" : edge === "e" || edge === "w" ? "inline" : "both";
		const snapped = snapToAspectRatio(inline, block, mainAxis);

		// 计算锚点（拖拽对角点）位置，使尺寸变化后锚点保持不动
		const anchorX = edge.includes("w") ? x + inline : x;
		const anchorY = edge.includes("n") ? y + block : y;
		const startX = edge.includes("w") ? anchorX - snapped.inline : anchorX;
		const startY = edge.includes("n") ? anchorY - snapped.block : anchorY;

		drag = {
			pointerId: event.pointerId,
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX,
			startY,
			startInlineSize: snapped.inline,
			startBlockSize: snapped.block,
			edge,
		};
		document.documentElement.dataset.windowResizing = edge;
		windowRootContext.popupElement()?.focus({ preventScroll: true });

		// 立即应用 snap 后的尺寸/位置
		batch(() => {
			windowRootContext.onSizeChange({ inline: snapped.inline, block: snapped.block });
			windowRootContext.onPositionChange({ x: startX, y: startY });
		});
	};

	const onPointerMove = (event: PointerEvent) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		const deltaX = event.clientX - drag.startClientX;
		const deltaY = event.clientY - drag.startClientY;

		const { edge } = drag;
		// 锚点：拖拽方向的相对侧
		const anchorX = edge.includes("w") ? drag.startX + drag.startInlineSize : drag.startX;
		const anchorY = edge.includes("n") ? drag.startY + drag.startBlockSize : drag.startY;

		// 候选尺寸（未约束）
		let requestedInline = drag.startInlineSize;
		let requestedBlock = drag.startBlockSize;
		if (edge.includes("e")) requestedInline = drag.startInlineSize + deltaX;
		else if (edge.includes("w")) requestedInline = drag.startInlineSize - deltaX;
		if (edge.includes("s")) requestedBlock = drag.startBlockSize + deltaY;
		else if (edge.includes("n")) requestedBlock = drag.startBlockSize - deltaY;

		const mainAxis: "inline" | "block" | "both" =
			edge === "n" || edge === "s" ? "block" : edge === "e" || edge === "w" ? "inline" : "both";
		const snapped = snapToAspectRatio(requestedInline, requestedBlock, mainAxis);

		const nextX = edge.includes("w") ? anchorX - snapped.inline : anchorX;
		const nextY = edge.includes("n") ? anchorY - snapped.block : anchorY;

		batch(() => {
			windowRootContext.onSizeChange({ inline: snapped.inline, block: snapped.block });
			windowRootContext.onPositionChange({ x: nextX, y: nextY });
		});
	};

	const onPointerUp = (event: PointerEvent) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		const element = event.currentTarget as HTMLElement;
		if (element.hasPointerCapture(event.pointerId)) {
			element.releasePointerCapture(event.pointerId);
		}
		drag = null;
		delete document.documentElement.dataset.windowResizing;
	};

	return (
		<div>
			<For each={EDGES}>
				{(edge) => (
					<div
						class={`${classes.resizeHandle} ${classes[`resizeHandle${edge.toUpperCase()}`]}`}
						data-edge={edge}
						onPointerDown={(event) => onPointerDown(edge, event)}
						onPointerMove={onPointerMove}
						onPointerUp={onPointerUp}
						onPointerCancel={onPointerUp}
						onLostPointerCapture={onPointerUp}
					/>
				)}
			</For>
		</div>
	);
}

export namespace WindowResizer {
	export type Props = WindowResizerProps;
}
