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
	startW: number;
	startH: number;
	edge: Edge;
}

export interface WindowResizerProps {}

export function WindowResizer(_props: WindowResizerProps) {
	const windowRootContext = useWindowRootContext();

	let drag: DragSnapshot | null = null;

	const onPointerDown = (edge: Edge, e: PointerEvent) => {
		if (e.button !== 0) return;
		const el = e.currentTarget as HTMLElement;
		e.preventDefault();
		e.stopPropagation();
		el.setPointerCapture(e.pointerId);

		const { inline, block } = windowRootContext.size();
		const { x, y } = windowRootContext.position();
		drag = {
			pointerId: e.pointerId,
			startClientX: e.clientX,
			startClientY: e.clientY,
			startX: x,
			startY: y,
			startW: inline,
			startH: block,
			edge,
		};
		document.documentElement.dataset.windowResizing = edge;
		windowRootContext.onFocusedChange(true);
	};

	const onPointerMove = (event: PointerEvent) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		const dx = event.clientX - drag.startClientX;
		const dy = event.clientY - drag.startClientY;

		let x = drag.startX;
		let y = drag.startY;
		let w = drag.startW;
		let h = drag.startH;
		const { edge } = drag;

		if (edge.includes("e")) {
			w = Math.max(drag.startW + dx, windowRootContext.minInlineSize);
		} else if (edge.includes("w")) {
			const newW = Math.max(drag.startW - dx, windowRootContext.minInlineSize);
			x = drag.startX + (drag.startW - newW);
			w = newW;
		}

		if (edge.includes("s")) {
			h = Math.max(drag.startH + dy, windowRootContext.minBlockSize);
		} else if (edge.includes("n")) {
			const newH = Math.max(drag.startH - dy, windowRootContext.minBlockSize);
			y = drag.startY + (drag.startH - newH);
			h = newH;
		}

		batch(() => {
			windowRootContext.onSizeChange({ inline: w, block: h });
			windowRootContext.onPositionChange({ x, y });
		});
	};

	const onPointerUp = (event: PointerEvent) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		const el = event.currentTarget as HTMLElement;
		if (el.hasPointerCapture(event.pointerId)) {
			el.releasePointerCapture(event.pointerId);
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
