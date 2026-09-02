import { createSignal, onCleanup, type Accessor } from "solid-js";

export type PageStepGestureAxis = "horizontal" | "vertical";

interface PageStepGestureOptions {
	stepDistance: Accessor<number>;
	gestureAxis: Accessor<PageStepGestureAxis>;
	onPageStep: (steps: number, event: PointerEvent) => void;
}

interface ActiveGesture {
	pointerId: number;
	anchorPosition: number;
	stepDistance: number;
	gestureAxis: PageStepGestureAxis;
	captureElement: Element;
	hasStepped: boolean;
}

/** Converts one captured pointer gesture into layout-independent relative page steps. */
export function createPageStepGesture(options: PageStepGestureOptions) {
	const [dragging, setDragging] = createSignal(false);
	let activeGesture: ActiveGesture | undefined;
	let captureDocument: Document | undefined;
	let suppressClick = false;
	let clearSuppressionTimer: ReturnType<typeof setTimeout> | undefined;

	const clearClickSuppression = () => {
		if (clearSuppressionTimer !== undefined) clearTimeout(clearSuppressionTimer);
		clearSuppressionTimer = undefined;
		suppressClick = false;
	};

	const scheduleClickSuppression = () => {
		clearClickSuppression();
		suppressClick = true;
		clearSuppressionTimer = setTimeout(clearClickSuppression, 0);
	};

	const stopWatchingCapture = () => {
		captureDocument?.removeEventListener("lostpointercapture", handleLostPointerCapture);
		captureDocument = undefined;
	};

	const start = (event: PointerEvent & { currentTarget: HTMLElement; target: Element }) => {
		if (activeGesture) return;
		const stepDistance = options.stepDistance();
		if (!Number.isFinite(stepDistance) || stepDistance <= 0) return;

		clearClickSuppression();
		const gestureAxis = options.gestureAxis();
		const captureElement = event.target;
		const gesture: ActiveGesture = {
			pointerId: event.pointerId,
			anchorPosition: projectPointer(event, gestureAxis),
			stepDistance,
			gestureAxis,
			captureElement,
			hasStepped: false,
		};
		try {
			captureElement.setPointerCapture(event.pointerId);
		} catch {
			return;
		}
		activeGesture = gesture;
		captureDocument = captureElement.ownerDocument;
		captureDocument.addEventListener("lostpointercapture", handleLostPointerCapture);
		setDragging(true);
	};

	const move = (event: PointerEvent) => {
		const gesture = activeGesture;
		if (!gesture || gesture.pointerId !== event.pointerId) return;
		if (event.buttons === 0) {
			finish(event.pointerId, false);
			return;
		}

		const distance = projectPointer(event, gesture.gestureAxis) - gesture.anchorPosition;
		const steps = Math.trunc(distance / gesture.stepDistance);
		if (steps === 0) return;

		gesture.anchorPosition += steps * gesture.stepDistance;
		gesture.hasStepped = true;
		event.preventDefault();
		options.onPageStep(steps, event);
	};

	const finish = (pointerId: number, suppressFollowingClick: boolean) => {
		const gesture = activeGesture;
		if (!gesture || gesture.pointerId !== pointerId) return;

		activeGesture = undefined;
		stopWatchingCapture();
		setDragging(false);
		try {
			if (gesture.captureElement.hasPointerCapture(pointerId)) {
				gesture.captureElement.releasePointerCapture(pointerId);
			}
		} catch {
			// The capture element may have been disconnected during the gesture.
		}
		if (suppressFollowingClick && gesture.hasStepped) scheduleClickSuppression();
	};

	function handleLostPointerCapture(event: PointerEvent) {
		finish(event.pointerId, false);
	}

	const consumeClickSuppression = () => {
		if (!suppressClick) return false;
		clearClickSuppression();
		return true;
	};

	onCleanup(() => {
		const gesture = activeGesture;
		if (gesture) finish(gesture.pointerId, false);
		clearClickSuppression();
	});

	return {
		dragging,
		start,
		move,
		end: (event: PointerEvent) => finish(event.pointerId, true),
		cancel: (event: PointerEvent) => finish(event.pointerId, false),
		consumeClickSuppression,
		cancelActive: () => {
			const gesture = activeGesture;
			if (gesture) finish(gesture.pointerId, false);
		},
	};
}

function projectPointer(
	event: Pick<PointerEvent, "clientX" | "clientY">,
	axis: PageStepGestureAxis,
) {
	return axis === "horizontal" ? event.clientX : event.clientY;
}
