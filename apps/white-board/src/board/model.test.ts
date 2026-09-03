import { describe, expect, it } from "vitest";
import {
	DOCUMENT_PIXEL_RATIO,
	IDENTITY_TRANSFORM,
	MAX_SELECTION_SCALE,
	MIN_SELECTION_SCALE,
	TOOL_WIDTHS,
	boundsAroundSegment,
	composeWaterWidth,
	centeredTransform,
	documentWidthForScreenSize,
	fitImageSize,
	gesturePointerPair,
	inverseTransformPoint,
	isIdentityTransform,
	limitRelativeChange,
	markerAlphaFromPressure,
	markerOrientationFromDelta,
	markerSampleSpacing,
	pencilAlphaFromPressure,
	pencilAlphaFromVelocity,
	pointInPolygon,
	pointsBounds,
	polygonArea,
	selectionOffsetFromDrag,
	shortestAngleDelta,
	snapDocumentCoordinate,
	snapToPixelGrid,
	transformBounds,
	transformPoint,
	transformScale,
	transformSelectionAroundPoint,
	translateTransform,
	wheelDeltaInPixels,
	wheelPanDelta,
	wheelRequestsZoom,
} from "./model";

describe("board geometry", () => {
	it("pads a segment on every side", () => {
		expect(
			boundsAroundSegment(
				{ x: 10, y: 30, pressure: 0.5, time: 0 },
				{ x: 20, y: 5, pressure: 0.5, time: 1 },
				4,
			),
		).toEqual({ left: 6, top: 1, right: 24, bottom: 34 });
	});

	it("uses the original water-pen and pencil width sets", () => {
		expect(TOOL_WIDTHS.whiteboard).toEqual([2, 3, 4, 6, 10]);
		expect(TOOL_WIDTHS.pencil).toEqual([4, 8, 14, 18, 22]);
	});
});

describe("mouse wheel navigation", () => {
	it("normalizes pixel, line and page wheel units", () => {
		expect(wheelDeltaInPixels(3, 0, 600)).toBe(3);
		expect(wheelDeltaInPixels(3, 1, 600)).toBe(48);
		expect(wheelDeltaInPixels(3, 2, 600)).toBe(1800);
	});

	it("preserves direct two-axis scrolling without shift", () => {
		expect(wheelPanDelta(12, -30, false)).toEqual({ x: 12, y: -30 });
	});

	it("maps a vertical wheel to horizontal while shift is held", () => {
		expect(wheelPanDelta(0, 30, true)).toEqual({ x: 30, y: 0 });
		expect(wheelPanDelta(-12, 30, true)).toEqual({ x: -12, y: 0 });
	});

	it("zooms for Command-wheel and browser-synthesized trackpad pinch events", () => {
		expect(wheelRequestsZoom(false, false)).toBe(false);
		expect(wheelRequestsZoom(true, false)).toBe(true);
		expect(wheelRequestsZoom(false, true)).toBe(true);
	});
});

describe("lasso geometry", () => {
	const polygon = [
		{ x: 10, y: 10 },
		{ x: 30, y: 10 },
		{ x: 30, y: 20 },
		{ x: 10, y: 20 },
	];

	it("measures the selected polygon", () => {
		expect(pointsBounds(polygon)).toEqual({ left: 10, top: 10, right: 30, bottom: 20 });
		expect(polygonArea(polygon)).toBe(200);
	});

	it("distinguishes points inside and outside", () => {
		expect(pointInPolygon({ x: 20, y: 15 }, polygon)).toBe(true);
		expect(pointInPolygon({ x: 40, y: 15 }, polygon)).toBe(false);
	});

	it("keeps selection drag offsets relative to the drag start", () => {
		expect(selectionOffsetFromDrag({ x: 15, y: -4 }, { x: 100, y: 80 }, { x: 130, y: 65 })).toEqual(
			{ x: 45, y: -19 },
		);
	});

	it("allows selection drag offsets to move beyond the document bounds", () => {
		expect(
			selectionOffsetFromDrag({ x: 0, y: 0 }, { x: 100, y: 100 }, { x: -50, y: 3400 }),
		).toEqual({ x: -150, y: 3300 });
	});

	it("translates an existing selection transform on the document pixel grid", () => {
		const transform = translateTransform(IDENTITY_TRANSFORM, 10.2, -4.2, DOCUMENT_PIXEL_RATIO);
		expect(transform.e).toBe(10);
		expect(transform.f).toBe(-4);
		expect(isIdentityTransform(transform)).toBe(false);
	});

	it("scales and rotates a selection around a fixed document point", () => {
		const pivot = { x: 100, y: 80 };
		const transform = transformSelectionAroundPoint(IDENTITY_TRANSFORM, pivot, 2, Math.PI / 2);
		expect(transformPoint(transform, pivot).x).toBeCloseTo(pivot.x);
		expect(transformPoint(transform, pivot).y).toBeCloseTo(pivot.y);
		expect(transformPoint(transform, { x: 110, y: 80 }).x).toBeCloseTo(100);
		expect(transformPoint(transform, { x: 110, y: 80 }).y).toBeCloseTo(100);
		const inverted = inverseTransformPoint(transform, { x: 100, y: 100 });
		expect(inverted?.x).toBeCloseTo(110);
		expect(inverted?.y).toBeCloseTo(80);
		const bounds = transformBounds({ left: 90, top: 70, right: 110, bottom: 90 }, transform);
		expect(bounds.left).toBeCloseTo(80);
		expect(bounds.top).toBeCloseTo(60);
		expect(bounds.right).toBeCloseTo(120);
		expect(bounds.bottom).toBeCloseTo(100);
	});

	it("keeps cumulative selection scale within the original range", () => {
		const minimum = transformSelectionAroundPoint(IDENTITY_TRANSFORM, { x: 0, y: 0 }, 0.01, 0);
		const maximum = transformSelectionAroundPoint(IDENTITY_TRANSFORM, { x: 0, y: 0 }, 100, 0);
		expect(transformScale(minimum)).toBeCloseTo(MIN_SELECTION_SCALE);
		expect(transformScale(maximum)).toBeCloseTo(MAX_SELECTION_SCALE);
	});

	it("keeps rotation continuous across the plus-minus pi boundary", () => {
		const degrees = (value: number) => (value * Math.PI) / 180;
		expect(shortestAngleDelta(degrees(-179), degrees(179))).toBeCloseTo(degrees(2));
		expect(shortestAngleDelta(degrees(179), degrees(-179))).toBeCloseTo(degrees(-2));
	});
});

describe("inserted image placement", () => {
	const bounds = { left: 100, top: 200, right: 1100, bottom: 700 };

	it("fits landscape and portrait images into eighty percent of the visible board", () => {
		expect(fitImageSize(1600, 800, bounds)).toEqual({ width: 800, height: 400 });
		expect(fitImageSize(400, 800, bounds)).toEqual({ width: 200, height: 400 });
	});

	it("upscales small images and centers the raster in the visible board", () => {
		const size = fitImageSize(100, 50, bounds);
		expect(size).toEqual({ width: 800, height: 400 });
		expect(centeredTransform(size.width, size.height, bounds)).toMatchObject({ e: 200, f: 250 });
	});
});

describe("original pencil dynamics", () => {
	it("limits pen pressure changes to five percent per sample", () => {
		expect(limitRelativeChange(0.5, 1, 0.05)).toBeCloseTo(0.525);
		expect(limitRelativeChange(0.5, 0, 0.05)).toBeCloseTo(0.475);
	});

	it("maps pen pressure to texture alpha", () => {
		expect(pencilAlphaFromPressure(0)).toBe(20);
		expect(pencilAlphaFromPressure(1)).toBe(170);
	});

	it("fades high-speed non-pressure input gradually", () => {
		expect(pencilAlphaFromVelocity(150, 3400)).toBe(150);
		expect(pencilAlphaFromVelocity(150, 13_000)).toBeCloseTo(138);
		expect(pencilAlphaFromVelocity(30, 0)).toBe(30);
	});
});

describe("original marker dynamics", () => {
	it("maps pen pressure through the original deceleration curve", () => {
		expect(markerAlphaFromPressure(0)).toBe(20);
		expect(markerAlphaFromPressure(0.5)).toBe(125);
		expect(markerAlphaFromPressure(1)).toBe(160);
	});

	it("uses denser pressure samples without capping wide marker spacing", () => {
		expect(markerSampleSpacing(12, false)).toBe(0.5);
		expect(markerSampleSpacing(12, true)).toBeCloseTo(12 * 0.040_909_09);
		expect(markerSampleSpacing(100, false)).toBeCloseTo(100 * 0.040_909_09);
	});

	it("locks the nib orientation from the dominant initial direction", () => {
		expect(markerOrientationFromDelta(10, 9)).toBe(0);
		expect(markerOrientationFromDelta(9, 10)).toBe(1);
		expect(markerOrientationFromDelta(-10, 10)).toBe(0);
	});
});

describe("original eraser sizing", () => {
	it("keeps each eraser level constant in screen space", () => {
		expect(documentWidthForScreenSize(40, 0.5)).toBe(80);
		expect(documentWidthForScreenSize(40, 2)).toBe(20);
	});
});

describe("tile display alignment", () => {
	it("snaps a shared document edge to an exact physical screen pixel", () => {
		const scale = 0.73;
		const offset = 17.2;
		const pixelRatio = 3;
		const edge = snapDocumentCoordinate(256, scale, offset, pixelRatio);
		const physicalCoordinate = (offset + edge * scale) * pixelRatio;
		expect(physicalCoordinate).toBeCloseTo(Math.round(physicalCoordinate));
		expect(snapDocumentCoordinate(256, scale, offset, pixelRatio)).toBe(edge);
	});

	it("keeps floating-selection moves on the document pixel grid", () => {
		expect(snapToPixelGrid(10.2, 3)).toBeCloseTo(10 + 1 / 3);
		expect(snapToPixelGrid(-4.2, 3)).toBeCloseTo(-4 - 1 / 3);
	});
});

describe("multi-pointer input policy", () => {
	it("selects two active touches and can rebase after one ends", () => {
		expect(gesturePointerPair([1])).toBeNull();
		expect(gesturePointerPair([1, 2])).toEqual([1, 2]);
		expect(gesturePointerPair([2, 3])).toEqual([2, 3]);
	});
});

describe("water-pen dynamic width policy", () => {
	it("uses pressure without adding a velocity effect for pens", () => {
		expect(composeWaterWidth(4, 10, 0, 0.7, true)).toBe(
			composeWaterWidth(4, 10, 100_000, 0.7, true),
		);
	});

	it("uses velocity without adding a pressure effect for mouse and touch", () => {
		expect(composeWaterWidth(4, 10, 3000, 0, false)).toBe(composeWaterWidth(4, 10, 3000, 1, false));
		expect(composeWaterWidth(4, 10, 3000, 0.5, false)).toBeGreaterThan(
			composeWaterWidth(4, 10, 0, 0.5, false),
		);
	});
});
