export const BOARD_SIZE = 3072;
export const DOCUMENT_PIXEL_RATIO = 1;
export const TILE_SIZE = 256;
export const MAX_HISTORY_LENGTH = 8;
export const MIN_SELECTION_SCALE = 0.35;
export const MAX_SELECTION_SCALE = 5;

export const COLORS = [
	{ name: "白", value: "#ffffff" },
	{ name: "灰1", value: "#ededed" },
	{ name: "灰2", value: "#e1e1e1" },
	{ name: "灰3", value: "#c8c8c8" },
	{ name: "灰4", value: "#969696" },
	{ name: "灰5", value: "#646464" },
	{ name: "灰6", value: "#323232" },
	{ name: "黑", value: "#000000" },
	{ name: "红", value: "#e64f45" },
	{ name: "橙", value: "#f58b3b" },
	{ name: "黄", value: "#f7d031" },
	{ name: "绿", value: "#97cc4e" },
	{ name: "浅蓝", value: "#59c4f7" },
	{ name: "深蓝", value: "#3a71f2" },
	{ name: "紫", value: "#a342eb" },
] as const;

export type DrawingTool = "whiteboard" | "pencil" | "marker" | "eraser" | "lasso";

export type BoardBackground = "white" | "line" | "dot" | "note";

export const TOOL_LABELS: Record<DrawingTool, string> = {
	whiteboard: "水性笔",
	pencil: "铅笔",
	marker: "荧光笔",
	eraser: "橡皮擦",
	lasso: "套索",
};

export const TOOL_WIDTHS: Record<DrawingTool, readonly number[]> = {
	whiteboard: [2, 3, 4, 6, 10],
	pencil: [4, 8, 14, 18, 22],
	marker: [12, 34, 56, 78, 100],
	eraser: [12, 40, 120],
	lasso: [1],
};

export interface BoardPoint {
	x: number;
	y: number;
	pressure: number;
	time: number;
}

export interface Bounds {
	left: number;
	top: number;
	right: number;
	bottom: number;
}

export interface AffineTransform {
	a: number;
	b: number;
	c: number;
	d: number;
	e: number;
	f: number;
}

export const IDENTITY_TRANSFORM: Readonly<AffineTransform> = {
	a: 1,
	b: 0,
	c: 0,
	d: 1,
	e: 0,
	f: 0,
};

export function clamp(value: number, minimum: number, maximum: number) {
	return Math.min(maximum, Math.max(minimum, value));
}

export function wheelDeltaInPixels(delta: number, deltaMode: number, pageSize: number) {
	if (deltaMode === 1) return delta * 16;
	if (deltaMode === 2) return delta * pageSize;
	return delta;
}

export function wheelPanDelta(deltaX: number, deltaY: number, shiftKey: boolean) {
	if (!shiftKey) return { x: deltaX, y: deltaY };
	return { x: Math.abs(deltaX) > Number.EPSILON ? deltaX : deltaY, y: 0 };
}

export function wheelRequestsZoom(metaKey: boolean, ctrlKey: boolean) {
	return metaKey || ctrlKey;
}

export function boundsAroundSegment(from: BoardPoint, to: BoardPoint, radius: number): Bounds {
	return {
		left: Math.min(from.x, to.x) - radius,
		top: Math.min(from.y, to.y) - radius,
		right: Math.max(from.x, to.x) + radius,
		bottom: Math.max(from.y, to.y) + radius,
	};
}

export function pointsBounds(points: readonly Pick<BoardPoint, "x" | "y">[]): Bounds {
	let left = Number.POSITIVE_INFINITY;
	let top = Number.POSITIVE_INFINITY;
	let right = Number.NEGATIVE_INFINITY;
	let bottom = Number.NEGATIVE_INFINITY;
	for (const point of points) {
		left = Math.min(left, point.x);
		top = Math.min(top, point.y);
		right = Math.max(right, point.x);
		bottom = Math.max(bottom, point.y);
	}
	return { left, top, right, bottom };
}

export function polygonArea(points: readonly Pick<BoardPoint, "x" | "y">[]) {
	let area = 0;
	for (let index = 0; index < points.length; index += 1) {
		const current = points[index]!;
		const next = points[(index + 1) % points.length]!;
		area += current.x * next.y - next.x * current.y;
	}
	return Math.abs(area) / 2;
}

export function pointInPolygon(
	point: Pick<BoardPoint, "x" | "y">,
	polygon: readonly Pick<BoardPoint, "x" | "y">[],
) {
	let inside = false;
	for (let currentIndex = 0, previousIndex = polygon.length - 1; currentIndex < polygon.length; ) {
		const current = polygon[currentIndex]!;
		const previous = polygon[previousIndex]!;
		if (
			current.y > point.y !== previous.y > point.y &&
			point.x <
				((previous.x - current.x) * (point.y - current.y)) / (previous.y - current.y) + current.x
		) {
			inside = !inside;
		}
		previousIndex = currentIndex;
		currentIndex += 1;
	}
	return inside;
}

const PRESSURE_WIDTH = [1.8, 2, 2.4, 2.6, 3.6] as const;
const VELOCITY_WIDTH = [0, 0, 1, 2, 4.6] as const;

function velocityWidthDelta(widthIndex: number, baseWidth: number, velocity: number) {
	const index = clamp(widthIndex, 0, VELOCITY_WIDTH.length - 1);
	if (index === 0) {
		return Math.max(-0.5 * baseWidth, -baseWidth * (velocity / 10_000));
	}
	if (index === 1) return 0;
	return Math.min(VELOCITY_WIDTH[index]! * baseWidth, (velocity / 3000) * baseWidth);
}

function pressureWidthDelta(widthIndex: number, baseWidth: number, pressure: number) {
	const index = clamp(widthIndex, 0, PRESSURE_WIDTH.length - 1);
	return ((PRESSURE_WIDTH[index]! - 0.66) * clamp(pressure, 0, 1) + 0.66 - 1) * baseWidth;
}

export function limitRelativeChange(previous: number, next: number, maximumRatio: number) {
	if (previous <= 0) return next;
	if (next < previous && (previous - next) / previous > maximumRatio) {
		return previous * (1 - maximumRatio);
	}
	if (next > previous && (next - previous) / next > maximumRatio) {
		return Math.min(1, previous * (1 + maximumRatio));
	}
	return next;
}

export function pencilAlphaFromPressure(pressure: number) {
	return clamp(pressure, 0, 1) * 150 + 20;
}

export function pencilAlphaFromVelocity(previousAlpha: number, velocity: number) {
	const target = Math.max(20, velocity > 3400 ? 150 - (velocity - 3400) / 100 : 150);
	if (target < previousAlpha && (previousAlpha - target) / previousAlpha > 0.08) {
		return previousAlpha * 0.92;
	}
	return target <= previousAlpha ? target : previousAlpha;
}

export function markerAlphaFromPressure(pressure: number) {
	const normalized = clamp(pressure, 0, 1);
	const decelerated = 1 - (1 - normalized) ** 2;
	return Math.trunc(decelerated * 140 + 20);
}

export function markerSampleSpacing(width: number, pressureSupported: boolean) {
	return Math.max(pressureSupported ? 0.3 : 0.5, width * 0.040_909_09);
}

export function markerOrientationFromDelta(deltaX: number, deltaY: number): 0 | 1 {
	return Math.abs(deltaX) >= Math.abs(deltaY) ? 0 : 1;
}

export function documentWidthForScreenSize(screenWidth: number, scale: number) {
	return screenWidth / Math.max(scale, Number.EPSILON);
}

export function snapDocumentCoordinate(
	coordinate: number,
	scale: number,
	offset: number,
	devicePixelRatio: number,
) {
	const safeScale = Math.max(scale, Number.EPSILON);
	const safePixelRatio = Math.max(devicePixelRatio, Number.EPSILON);
	const snappedScreenCoordinate =
		Math.round((offset + coordinate * safeScale) * safePixelRatio) / safePixelRatio;
	return (snappedScreenCoordinate - offset) / safeScale;
}

export function snapToPixelGrid(coordinate: number, pixelRatio: number) {
	const safePixelRatio = Math.max(pixelRatio, Number.EPSILON);
	return Math.round(coordinate * safePixelRatio) / safePixelRatio;
}

export function shortestAngleDelta(current: number, previous: number) {
	return Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
}

export function transformPoint(transform: AffineTransform, point: Pick<BoardPoint, "x" | "y">) {
	return {
		x: transform.a * point.x + transform.c * point.y + transform.e,
		y: transform.b * point.x + transform.d * point.y + transform.f,
	};
}

export function inverseTransformPoint(
	transform: AffineTransform,
	point: Pick<BoardPoint, "x" | "y">,
) {
	const determinant = transform.a * transform.d - transform.b * transform.c;
	if (Math.abs(determinant) < Number.EPSILON) return null;
	const x = point.x - transform.e;
	const y = point.y - transform.f;
	return {
		x: (transform.d * x - transform.c * y) / determinant,
		y: (-transform.b * x + transform.a * y) / determinant,
	};
}

export function transformBounds(bounds: Bounds, transform: AffineTransform): Bounds {
	const points = [
		transformPoint(transform, { x: bounds.left, y: bounds.top }),
		transformPoint(transform, { x: bounds.right, y: bounds.top }),
		transformPoint(transform, { x: bounds.right, y: bounds.bottom }),
		transformPoint(transform, { x: bounds.left, y: bounds.bottom }),
	];
	return pointsBounds(points);
}

export function transformScale(transform: AffineTransform) {
	return Math.hypot(transform.a, transform.b);
}

export function translateTransform(
	transform: AffineTransform,
	deltaX: number,
	deltaY: number,
	pixelRatio: number,
): AffineTransform {
	return {
		...transform,
		e: snapToPixelGrid(transform.e + deltaX, pixelRatio),
		f: snapToPixelGrid(transform.f + deltaY, pixelRatio),
	};
}

function multiplyTransforms(left: AffineTransform, right: AffineTransform): AffineTransform {
	return {
		a: left.a * right.a + left.c * right.b,
		b: left.b * right.a + left.d * right.b,
		c: left.a * right.c + left.c * right.d,
		d: left.b * right.c + left.d * right.d,
		e: left.a * right.e + left.c * right.f + left.e,
		f: left.b * right.e + left.d * right.f + left.f,
	};
}

export function transformSelectionAroundPoint(
	transform: AffineTransform,
	pivot: Pick<BoardPoint, "x" | "y">,
	scaleFactor: number,
	rotationRadians: number,
): AffineTransform {
	const currentScale = Math.max(transformScale(transform), Number.EPSILON);
	const nextScale = clamp(currentScale * scaleFactor, MIN_SELECTION_SCALE, MAX_SELECTION_SCALE);
	const appliedScale = nextScale / currentScale;
	const cosine = Math.cos(rotationRadians) * appliedScale;
	const sine = Math.sin(rotationRadians) * appliedScale;
	return multiplyTransforms(
		{
			a: cosine,
			b: sine,
			c: -sine,
			d: cosine,
			e: pivot.x - cosine * pivot.x + sine * pivot.y,
			f: pivot.y - sine * pivot.x - cosine * pivot.y,
		},
		transform,
	);
}

export function fitImageSize(
	sourceWidth: number,
	sourceHeight: number,
	bounds: Bounds,
	fillRatio = 0.8,
) {
	const maximumWidth = Math.max(1, (bounds.right - bounds.left) * fillRatio);
	const maximumHeight = Math.max(1, (bounds.bottom - bounds.top) * fillRatio);
	const safeWidth = Math.max(1, sourceWidth);
	const safeHeight = Math.max(1, sourceHeight);
	if (safeWidth / maximumWidth > safeHeight / maximumHeight) {
		return {
			width: Math.max(1, Math.trunc(maximumWidth)),
			height: Math.max(1, Math.trunc((maximumWidth / safeWidth) * safeHeight)),
		};
	}
	return {
		width: Math.max(1, Math.trunc((maximumHeight / safeHeight) * safeWidth)),
		height: Math.max(1, Math.trunc(maximumHeight)),
	};
}

export function centeredTransform(width: number, height: number, bounds: Bounds): AffineTransform {
	return {
		...IDENTITY_TRANSFORM,
		e: (bounds.left + bounds.right - width) / 2,
		f: (bounds.top + bounds.bottom - height) / 2,
	};
}

export function isIdentityTransform(transform: AffineTransform, epsilon = 0.000_1) {
	return (
		Math.abs(transform.a - 1) <= epsilon &&
		Math.abs(transform.b) <= epsilon &&
		Math.abs(transform.c) <= epsilon &&
		Math.abs(transform.d - 1) <= epsilon &&
		Math.abs(transform.e) <= epsilon &&
		Math.abs(transform.f) <= epsilon
	);
}

export function gesturePointerPair(pointerIds: readonly number[]): [number, number] | null {
	const first = pointerIds[0];
	const second = pointerIds[1];
	return first === undefined || second === undefined ? null : [first, second];
}

export function selectionOffsetFromDrag(
	startOffset: { x: number; y: number },
	startPoint: { x: number; y: number },
	currentPoint: { x: number; y: number },
) {
	return {
		x: startOffset.x + currentPoint.x - startPoint.x,
		y: startOffset.y + currentPoint.y - startPoint.y,
	};
}

/**
 * Water-pen policy for the web port: a pressure-capable pen uses pressure only;
 * mouse and ordinary touch input use the original app's velocity response only.
 */
export function composeWaterWidth(
	widthIndex: number,
	baseWidth: number,
	velocity: number,
	pressure: number,
	pressureSupported: boolean,
) {
	const dynamicDelta = pressureSupported
		? pressureWidthDelta(widthIndex, baseWidth, pressure)
		: velocityWidthDelta(widthIndex, baseWidth, velocity);
	return Math.max(0.3, baseWidth + dynamicDelta);
}
