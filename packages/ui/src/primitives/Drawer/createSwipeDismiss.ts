// Gesture state machine adapted from Base UI v1.7.0 useSwipeDismiss.
// See LICENSE.base-ui.txt in this directory.
import { onCleanup } from "solid-js";
import type { DrawerSwipeDirection } from "./DrawerRootContext.tsx";

type SwipeEvent = PointerEvent | TouchEvent;
type Point = { x: number; y: number };

export interface SwipeProgressDetails {
	deltaX: number;
	deltaY: number;
	direction: DrawerSwipeDirection | undefined;
}

export interface SwipeReleaseDetails extends SwipeProgressDetails {
	event: SwipeEvent;
	velocityX: number;
	velocityY: number;
	releaseVelocityX: number;
	releaseVelocityY: number;
}

interface CreateSwipeDismissOptions {
	enabled: () => boolean;
	direction: () => DrawerSwipeDirection;
	element: () => HTMLElement | undefined;
	canStart: (point: Point, event: SwipeEvent) => boolean;
	shouldIgnoreTarget?: (point: Point, event: SwipeEvent) => boolean;
	onSwipeStart?: (event: SwipeEvent) => void;
	onSwipingChange?: (swiping: boolean) => void;
	onProgress?: (progress: number, details: SwipeProgressDetails) => void;
	onRelease: (details: SwipeReleaseDetails) => boolean | undefined;
	onDismiss: (event: SwipeEvent, direction: DrawerSwipeDirection) => void;
}

interface StartOptions {
	deferred?: boolean;
}

const REVERSE_CANCEL_THRESHOLD = 10;
const MIN_VELOCITY_DURATION_MS = 50;
const MIN_RELEASE_VELOCITY_DURATION_MS = 16;
const MAX_RELEASE_VELOCITY_AGE_MS = 80;

export function getSwipeDisplacement(
	direction: DrawerSwipeDirection,
	deltaX: number,
	deltaY: number,
): number {
	switch (direction) {
		case "up":
			return -deltaY;
		case "down":
			return deltaY;
		case "left":
			return -deltaX;
		case "right":
			return deltaX;
	}
}

function getPoint(event: SwipeEvent): Point | null {
	if ("touches" in event) {
		const touch = event.touches[0];
		return touch ? { x: touch.clientX, y: touch.clientY } : null;
	}
	return { x: event.clientX, y: event.clientY };
}

function getValidTimeStamp(timeStamp: number): number | null {
	return Number.isFinite(timeStamp) && timeStamp > 0 ? timeStamp : null;
}

function hasPrimaryMouseButton(buttons: number): boolean {
	return buttons % 2 === 1;
}

function safelyChangePointerCapture(
	element: HTMLElement,
	pointerId: number,
	method: "setPointerCapture" | "releasePointerCapture",
): void {
	const pointerCaptureMethod = element[method];
	if (typeof pointerCaptureMethod !== "function") return;
	try {
		pointerCaptureMethod.call(element, pointerId);
	} catch (error) {
		if (error && typeof error === "object" && "name" in error && error.name === "NotFoundError") {
			return;
		}
		throw error;
	}
}

function getElementTransform(element: HTMLElement): { x: number; y: number; scale: number } {
	const transform = element.ownerDocument.defaultView?.getComputedStyle(element).transform;
	let x = 0;
	let y = 0;
	let scale = 1;
	if (!transform || transform === "none") return { x, y, scale };

	const matrix = transform.match(/matrix(?:3d)?\(([^)]+)\)/);
	if (!matrix) return { x, y, scale };
	const values = (matrix[1] ?? "").split(",").map((value) => Number.parseFloat(value.trim()));
	if (values.length === 6) {
		x = values[4] ?? 0;
		y = values[5] ?? 0;
		const scaleX = values[0] ?? 1;
		const skewY = values[1] ?? 0;
		scale = Math.sqrt(scaleX * scaleX + skewY * skewY);
	} else if (values.length === 16) {
		x = values[12] ?? 0;
		y = values[13] ?? 0;
		scale = values[0] ?? 1;
	}
	return { x, y, scale };
}

function dampDisallowedMovement(value: number): number {
	return Math.sign(value) * Math.abs(value) ** 0.5;
}

export function createSwipeDismiss(options: CreateSwipeDismissOptions) {
	let active = false;
	let pending = false;
	let firstMove = false;
	let sawPrimaryButtonsOnMove = false;
	let cancelledByReversal = false;
	let intendedDirection: DrawerSwipeDirection | undefined;
	let pendingPoint: Point | null = null;
	let pendingTime: number | null = null;
	let startPoint: Point = { x: 0, y: 0 };
	let lastPoint: Point | null = null;
	let cancelBaseline: Point = { x: 0, y: 0 };
	let initialTransform = { x: 0, y: 0, scale: 1 };
	let offset = { x: 0, y: 0 };
	let elementSize = { width: 0, height: 0 };
	let swipeStartTime: number | null = null;
	let lastSample: { x: number; y: number; time: number } | null = null;
	let lastVelocity = { x: 0, y: 0 };
	let maxDisplacement = 0;
	let styleSnapshot: { transition: string; transform: string } | null = null;

	function setActive(next: boolean): void {
		if (active === next) return;
		active = next;
		options.onSwipingChange?.(next);
	}

	function setMovementVariables(deltaX: number, deltaY: number): void {
		const element = options.element();
		if (!element) return;
		element.style.setProperty("--drawer-swipe-movement-x", `${deltaX}px`);
		element.style.setProperty("--drawer-swipe-movement-y", `${deltaY}px`);
	}

	function syncDragStyles(swiping: boolean): void {
		const element = options.element();
		if (!element) {
			if (!swiping) styleSnapshot = null;
			return;
		}

		if (swiping) {
			if (!styleSnapshot) {
				styleSnapshot = {
					transition: element.style.transition,
					transform: element.style.transform,
				};
			}
			element.style.transition = "none";
			element.style.transform = `translate3d(${offset.x}px,${offset.y}px,0) scale(${initialTransform.scale})`;
		} else if (styleSnapshot) {
			element.style.transition = styleSnapshot.transition;
			element.style.transform = styleSnapshot.transform;
			styleSnapshot = null;
		}

		setMovementVariables(offset.x - initialTransform.x, offset.y - initialTransform.y);
	}

	function updateProgress(details: SwipeProgressDetails): void {
		const direction = options.direction();
		const size =
			direction === "left" || direction === "right" ? elementSize.width : elementSize.height;
		const displacement = getSwipeDisplacement(direction, details.deltaX, details.deltaY);
		const progress =
			size > 0 && initialTransform.scale > 0 && displacement > 0
				? Math.min(1, displacement / (size * initialTransform.scale))
				: 0;
		options.onProgress?.(progress, details);
	}

	function recordSample(nextOffset: Point, timeStamp: number | null): void {
		if (timeStamp === null) return;
		if (lastSample && timeStamp > lastSample.time) {
			const duration = Math.max(timeStamp - lastSample.time, MIN_RELEASE_VELOCITY_DURATION_MS);
			lastVelocity = {
				x: (nextOffset.x - lastSample.x) / duration,
				y: (nextOffset.y - lastSample.y) / duration,
			};
		}
		lastSample = { ...nextOffset, time: timeStamp };
	}

	function clearPending(): void {
		pending = false;
		pendingPoint = null;
		pendingTime = null;
	}

	function begin(event: SwipeEvent, point: Point, preservePendingStart: boolean): boolean {
		if (!options.enabled() || !options.canStart(point, event)) return false;
		if (options.shouldIgnoreTarget?.(point, event)) return false;
		const element = options.element();
		if (!element) return false;

		const preservedPoint = pendingPoint;
		const preservedTime = pendingTime;
		clearPending();
		cancelledByReversal = false;
		intendedDirection = undefined;
		maxDisplacement = 0;
		initialTransform = getElementTransform(element);
		offset = { x: initialTransform.x, y: initialTransform.y };
		elementSize = { width: element.offsetWidth, height: element.offsetHeight };

		if (preservePendingStart && preservedPoint) {
			startPoint = preservedPoint;
			lastPoint = preservedPoint;
			cancelBaseline = preservedPoint;
			swipeStartTime = preservedTime;
			firstMove = false;
		} else {
			startPoint = point;
			lastPoint = point;
			cancelBaseline = point;
			swipeStartTime = getValidTimeStamp(event.timeStamp);
			firstMove = true;
		}
		lastSample = null;
		lastVelocity = { x: 0, y: 0 };
		recordSample(offset, swipeStartTime);

		if (!("touches" in event)) {
			safelyChangePointerCapture(element, event.pointerId, "setPointerCapture");
		}

		options.onSwipeStart?.(event);
		setActive(true);
		syncDragStyles(true);
		updateProgress({ deltaX: 0, deltaY: 0, direction: undefined });
		return true;
	}

	function start(event: SwipeEvent, startOptions: StartOptions = {}): void {
		if (!options.enabled() || event.defaultPrevented) return;
		if (!("touches" in event) && event.button !== 0) return;
		const point = getPoint(event);
		if (!point) return;

		pending = true;
		pendingPoint = point;
		pendingTime = getValidTimeStamp(event.timeStamp);
		sawPrimaryButtonsOnMove = !("touches" in event);
		if (!startOptions.deferred) begin(event, point, false);
	}

	function activatePending(event: SwipeEvent, preservePendingStart: boolean): boolean {
		const point = getPoint(event);
		return point ? begin(event, point, preservePendingStart) : false;
	}

	function processMove(event: SwipeEvent, point: Point, movement: Point): void {
		if (!options.enabled() || !active) return;
		if (!("touches" in event)) event.preventDefault();

		if (firstMove) {
			firstMove = false;
			startPoint = point;
			const moveTime = getValidTimeStamp(event.timeStamp);
			if (moveTime !== null) swipeStartTime = moveTime;
		}

		if (
			(movement.y < 0 && point.y > cancelBaseline.y) ||
			(movement.y > 0 && point.y < cancelBaseline.y)
		) {
			cancelBaseline = { x: cancelBaseline.x, y: point.y };
		}
		if (
			(movement.x < 0 && point.x > cancelBaseline.x) ||
			(movement.x > 0 && point.x < cancelBaseline.x)
		) {
			cancelBaseline = { x: point.x, y: cancelBaseline.y };
		}

		const deltaX = point.x - startPoint.x;
		const deltaY = point.y - startPoint.y;
		const cancelDeltaX = point.x - cancelBaseline.x;
		const cancelDeltaY = point.y - cancelBaseline.y;
		const direction = options.direction();
		const displacement = getSwipeDisplacement(direction, deltaX, deltaY);

		if (!intendedDirection && displacement > 0) {
			intendedDirection = direction;
			maxDisplacement = displacement;
		} else if (intendedDirection) {
			const currentDisplacement = getSwipeDisplacement(direction, cancelDeltaX, cancelDeltaY);
			if (currentDisplacement > getThreshold(options.element(), direction)) {
				cancelledByReversal = false;
			} else if (maxDisplacement - currentDisplacement >= REVERSE_CANCEL_THRESHOLD) {
				cancelledByReversal = true;
			}
		}

		let nextX = initialTransform.x;
		let nextY = initialTransform.y;
		if (direction === "left" || direction === "right") {
			const allowed = direction === "left" ? deltaX <= 0 : deltaX >= 0;
			nextX += allowed ? deltaX : dampDisallowedMovement(deltaX);
		} else {
			const allowed = direction === "up" ? deltaY <= 0 : deltaY >= 0;
			nextY += allowed ? deltaY : dampDisallowedMovement(deltaY);
		}

		const changed = nextX !== offset.x || nextY !== offset.y;
		offset = { x: nextX, y: nextY };
		if (changed) syncDragStyles(true);
		recordSample(offset, getValidTimeStamp(event.timeStamp));
		updateProgress({
			deltaX: offset.x - initialTransform.x,
			deltaY: offset.y - initialTransform.y,
			direction: intendedDirection,
		});
	}

	function move(event: SwipeEvent): void {
		const point = getPoint(event);
		if (!point) return;
		let endAfterMove = false;

		if (!("touches" in event)) {
			const hasPrimary = hasPrimaryMouseButton(event.buttons);
			if (hasPrimary) sawPrimaryButtonsOnMove = true;
			if (event.buttons !== 0 && !hasPrimary) {
				cancel(event);
				return;
			}
			if (event.buttons === 0 && sawPrimaryButtonsOnMove) {
				if (!active) {
					end(event);
					return;
				}
				endAfterMove = true;
			}
		}

		if (!active && pending && options.canStart(point, event)) begin(event, point, false);
		const previous = lastPoint;
		const movement = previous
			? { x: point.x - previous.x, y: point.y - previous.y }
			: { x: 0, y: 0 };
		lastPoint = point;
		processMove(event, point, movement);
		if (endAfterMove) end(event);
	}

	function end(event: SwipeEvent): void {
		if (!options.enabled()) return;
		const deltaX = offset.x - initialTransform.x;
		const deltaY = offset.y - initialTransform.y;
		if (!active) {
			clearPending();
			return;
		}

		setActive(false);
		clearPending();
		sawPrimaryButtonsOnMove = false;
		const element = options.element();
		if (element && !("touches" in event)) {
			safelyChangePointerCapture(element, event.pointerId, "releasePointerCapture");
		}

		const endTime = getValidTimeStamp(event.timeStamp);
		const duration =
			swipeStartTime !== null && endTime !== null && endTime > swipeStartTime
				? endTime - swipeStartTime
				: 0;
		const velocityDuration = duration > 0 ? Math.max(duration, MIN_VELOCITY_DURATION_MS) : 0;
		const velocityX = velocityDuration > 0 ? deltaX / velocityDuration : 0;
		const velocityY = velocityDuration > 0 ? deltaY / velocityDuration : 0;
		let releaseVelocityX = lastVelocity.x;
		let releaseVelocityY = lastVelocity.y;
		if (lastSample && endTime !== null && endTime >= lastSample.time) {
			const age = endTime - lastSample.time;
			if (age > MAX_RELEASE_VELOCITY_AGE_MS) {
				releaseVelocityX = 0;
				releaseVelocityY = 0;
			}
		}

		const releaseDecision = options.onRelease({
			event,
			deltaX,
			deltaY,
			direction: intendedDirection,
			velocityX,
			velocityY,
			releaseVelocityX,
			releaseVelocityY,
		});
		const shouldDismiss =
			typeof releaseDecision === "boolean"
				? releaseDecision
				: !cancelledByReversal &&
					intendedDirection !== undefined &&
					getSwipeDisplacement(intendedDirection, deltaX, deltaY) >
						getThreshold(options.element(), intendedDirection);

		if (shouldDismiss && intendedDirection) {
			syncDragStyles(false);
			options.onDismiss(event, intendedDirection);
			return;
		}

		offset = { x: initialTransform.x, y: initialTransform.y };
		intendedDirection = undefined;
		syncDragStyles(false);
		updateProgress({ deltaX: 0, deltaY: 0, direction: undefined });
	}

	function cancel(event?: PointerEvent): void {
		clearPending();
		if (!active) return;
		setActive(false);
		if (event) {
			const element = options.element();
			if (element) safelyChangePointerCapture(element, event.pointerId, "releasePointerCapture");
		}
		offset = { x: initialTransform.x, y: initialTransform.y };
		intendedDirection = undefined;
		syncDragStyles(false);
		updateProgress({ deltaX: 0, deltaY: 0, direction: undefined });
	}

	function reset(): void {
		clearPending();
		if (active) setActive(false);
		active = false;
		firstMove = false;
		sawPrimaryButtonsOnMove = false;
		cancelledByReversal = false;
		intendedDirection = undefined;
		startPoint = { x: 0, y: 0 };
		lastPoint = null;
		cancelBaseline = { x: 0, y: 0 };
		initialTransform = { x: 0, y: 0, scale: 1 };
		offset = { x: 0, y: 0 };
		elementSize = { width: 0, height: 0 };
		swipeStartTime = null;
		lastSample = null;
		lastVelocity = { x: 0, y: 0 };
		maxDisplacement = 0;
		syncDragStyles(false);
		setMovementVariables(0, 0);
		options.onProgress?.(0, { deltaX: 0, deltaY: 0, direction: undefined });
	}

	onCleanup(reset);

	return {
		activatePending,
		cancel,
		end,
		isActive: () => active,
		isPending: () => pending,
		move,
		reset,
		start,
	};
}

export function getThreshold(
	element: HTMLElement | undefined,
	direction: DrawerSwipeDirection,
): number {
	if (!element) return 10;
	const size =
		direction === "left" || direction === "right" ? element.offsetWidth : element.offsetHeight;
	return Math.max(size * 0.5, 10);
}
