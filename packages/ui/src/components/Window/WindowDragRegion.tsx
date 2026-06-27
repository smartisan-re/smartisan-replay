import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { callHandler } from "../../utils/index.ts";
import classes from "./index.module.scss";
import dragRegionClasses from "./WindowDragRegion.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowDragRegionProps extends JSX.HTMLAttributes<HTMLDivElement> {}

interface DragSnapshot {
	pointerId: number;
	startClientX: number;
	startClientY: number;
	startX: number;
	startY: number;
}

type PointerHandler = JSX.EventHandler<HTMLDivElement, PointerEvent>;

export function WindowDragRegion(props: WindowDragRegionProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, [
		"class",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
	]);

	let drag: DragSnapshot | null = null;

	const handlePointerDown: PointerHandler = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (event.button !== 0) return;
		if (event.detail > 1) return; // 双击标题栏的默认行为这里不处理

		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);

		const { x, y } = windowRootContext.position();
		drag = {
			pointerId: event.pointerId,
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: x,
			startY: y,
		};
		document.documentElement.dataset.windowDragging = "";
		windowRootContext.popupElement()?.focus({ preventScroll: true });
	};

	const handlePointerMove: PointerHandler = (event) => {
		callHandler(event, local.onPointerMove);
		if (!drag || drag.pointerId !== event.pointerId) return;
		const dx = event.clientX - drag.startClientX;
		const dy = event.clientY - drag.startClientY;
		windowRootContext.onPositionChange({ x: drag.startX + dx, y: drag.startY + dy });
	};

	const endDrag = (event: Parameters<PointerHandler>[0]) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		drag = null;
		delete document.documentElement.dataset.windowDragging;
	};

	const handlePointerUp: PointerHandler = (event) => {
		callHandler(event, local.onPointerUp);
		endDrag(event);
	};

	const handlePointerCancel: PointerHandler = (event) => {
		callHandler(event, local.onPointerCancel);
		endDrag(event);
	};

	return (
		<div
			class={clsx(classes.dragRegion, dragRegionClasses.dragRegion, local.class)}
			onPointerDown={handlePointerDown}
			onPointerMove={handlePointerMove}
			onPointerUp={handlePointerUp}
			onPointerCancel={handlePointerCancel}
			onLostPointerCapture={handlePointerCancel}
			{...others}
		/>
	);
}

export namespace WindowDragRegion {
	export type Props = WindowDragRegionProps;
}
