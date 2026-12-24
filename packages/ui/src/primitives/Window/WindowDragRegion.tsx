import { type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useOptionalWindowManagerContext } from "./WindowManagerContext.tsx";
import { useOptionalWindowMountScopeContext } from "./WindowMountScopeContext.tsx";
import { useWindowRootContext } from "./WindowRootContext.tsx";

interface DragSnapshot {
	pointerId: number;
	startClientX: number;
	startClientY: number;
	startX: number;
	startY: number;
	ownerDocument: Document;
}

export interface WindowDragRegionProps extends useRender.ComponentProps<"div"> {}

/** A pointer-capturing region that moves its owning window. */
export function WindowDragRegion(props: WindowDragRegionProps): JSX.Element {
	const context = useWindowRootContext();
	const manager = useOptionalWindowManagerContext();
	const mountScope = useOptionalWindowMountScopeContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"onPointerDown",
		"onDblClick",
		"onPointerMove",
		"onPointerUp",
		"onPointerCancel",
		"onLostPointerCapture",
	]);

	let drag: DragSnapshot | undefined;
	const movable = () =>
		context.visibility() === "visible" &&
		context.presentation() === "windowed" &&
		context.placement() === "normal";
	const minimumY = () => {
		const workArea = manager?.workAreaRect();
		if (!workArea) return undefined;
		const mount = mountScope?.container ?? manager?.stageElement();
		const mountTop = mount instanceof Element ? mount.getBoundingClientRect().top : 0;
		return workArea.top - mountTop;
	};

	const handlePointerDown: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (!movable() || event.button !== 0 || event.detail > 1) return;

		event.preventDefault();
		event.currentTarget.setPointerCapture(event.pointerId);
		const position = context.position();
		drag = {
			pointerId: event.pointerId,
			startClientX: event.clientX,
			startClientY: event.clientY,
			startX: position.x,
			startY: position.y,
			ownerDocument: event.currentTarget.ownerDocument,
		};
		drag.ownerDocument.documentElement.dataset.windowDragging = "";
		context.popupElement()?.focus({ preventScroll: true });
	};
	const handleDoubleClick: JSX.EventHandler<HTMLDivElement, MouseEvent> = (event) => {
		if (callHandler(event, local.onDblClick)) return;
		if (event.button !== 0 || context.presentation() === "fullscreen") return;
		context.setPlacement(context.placement() === "maximized" ? "normal" : "maximized");
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerMove);
		if (!drag || drag.pointerId !== event.pointerId) return;
		const nextY = drag.startY + event.clientY - drag.startClientY;
		const boundaryY = minimumY();
		context.setPosition({
			x: drag.startX + event.clientX - drag.startClientX,
			y: boundaryY === undefined ? nextY : Math.max(boundaryY, nextY),
		});
	};

	const endDrag = (event: PointerEvent & { currentTarget: HTMLDivElement }) => {
		if (!drag || drag.pointerId !== event.pointerId) return;
		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		delete drag.ownerDocument.documentElement.dataset.windowDragging;
		drag = undefined;
	};

	const handlePointerUp: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerUp);
		endDrag(event);
	};
	const handlePointerCancel: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onPointerCancel);
		endDrag(event);
	};
	const handleLostPointerCapture: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		callHandler(event, local.onLostPointerCapture);
		endDrag(event);
	};

	onCleanup(() => {
		if (drag) delete drag.ownerDocument.documentElement.dataset.windowDragging;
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
			onPointerDown: handlePointerDown,
			onDblClick: handleDoubleClick,
			onPointerMove: handlePointerMove,
			onPointerUp: handlePointerUp,
			onPointerCancel: handlePointerCancel,
			onLostPointerCapture: handleLostPointerCapture,
		},
	});
	return <>{element()}</>;
}

export namespace WindowDragRegion {
	export type Props = WindowDragRegionProps;
}
