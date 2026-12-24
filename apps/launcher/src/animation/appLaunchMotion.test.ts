import { describe, expect, it } from "vitest";
import {
	ORIGINAL_APP_LAUNCH_DURATION_MS,
	originalAppLaunchFaces,
	sampleOriginalAppLaunchMotion,
} from "./appLaunchMotion";

const viewport = { width: 1080, height: 2340 };
const source = { x: 360, y: 540, width: 360, height: 540 };

function expectPoint(point: Readonly<{ x: number; y: number }>, x: number, y: number) {
	expect(point.x).toBeCloseTo(x, 5);
	expect(point.y).toBeCloseTo(y, 5);
}

function signedScreenArea(points: readonly Readonly<{ x: number; y: number }>[]) {
	return points.reduce((area, point, index) => {
		const next = points[(index + 1) % points.length]!;
		return area + point.x * next.y - next.x * point.y;
	}, 0);
}

function mean(values: readonly number[]) {
	return values.reduce((sum, value) => sum + value, 0) / values.length;
}

describe("original app-launch motion", () => {
	it("uses the recovered WindowManager duration", () => {
		expect(ORIGINAL_APP_LAUNCH_DURATION_MS).toBe(300);
	});

	it("projects the +40 front face exactly onto the clicked Cell", () => {
		const frame = sampleOriginalAppLaunchMotion(0, source, viewport);
		const front = originalAppLaunchFaces(frame, viewport).find((face) => face.id === "front")!;

		// Screen Y points down, so this positive winding becomes clockwise after
		// Pixi's clip-space Y flip and is retained by the prism's GPU culling.
		expect(signedScreenArea(front.corners)).toBeGreaterThan(0);
		expectPoint(front.corners[0], source.x, source.y);
		expectPoint(front.corners[1], source.x + source.width, source.y);
		expectPoint(front.corners[2], source.x + source.width, source.y + source.height);
		expectPoint(front.corners[3], source.x, source.y + source.height);
		expect(frame.compositeSurfaceAlpha).toBe(1);
		expect(frame.dimAlpha).toBe(0);
	});

	it("projects the rotated -40 back face exactly onto the viewport", () => {
		const frame = sampleOriginalAppLaunchMotion(1, source, viewport);
		const faces = originalAppLaunchFaces(frame, viewport);
		const front = faces.find((face) => face.id === "front")!;
		const back = faces.find((face) => face.id === "back")!;

		expect(signedScreenArea(front.corners)).toBeLessThan(0);
		expect(signedScreenArea(back.corners)).toBeGreaterThan(0);
		expectPoint(back.corners[0], 0, 0);
		expectPoint(back.corners[1], viewport.width, 0);
		expectPoint(back.corners[2], viewport.width, viewport.height);
		expectPoint(back.corners[3], 0, viewport.height);
		expect(frame.compositeSurfaceAlpha).toBe(0);
		expect(frame.dimAlpha).toBe(1);
	});

	it("keeps one reversible compositor handoff for repeated redirection", () => {
		const frame = sampleOriginalAppLaunchMotion(0.25, source, viewport);

		expect(frame.compositeSurfaceAlpha).toBeCloseTo(1 - frame.dimAlpha);
		// Direction is represented only by whether the shared progress is moving
		// toward 0 or 1, so the same absolute progress cannot change appearance.
		expect(sampleOriginalAppLaunchMotion(0.25, source, viewport)).toEqual(frame);
	});

	it("unfolds the four sides between coplanar Cell and application endpoints", () => {
		const openingFaces = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(0, source, viewport),
			viewport,
		);
		const openedFaces = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(1, source, viewport),
			viewport,
		);
		const openingTurn = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(0.25, source, viewport),
			viewport,
		);
		const closingTurn = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(0.75, source, viewport),
			viewport,
		);
		const sides = new Set(["left", "right", "top", "bottom"]);

		for (const face of [...openingFaces, ...openedFaces].filter(({ id }) => sides.has(id))) {
			expect(Math.abs(signedScreenArea(face.corners))).toBeCloseTo(0, 5);
		}
		const openingFront = openingTurn.find((face) => face.id === "front")!;
		const openingBack = openingTurn.find((face) => face.id === "back")!;
		const closingFront = closingTurn.find((face) => face.id === "front")!;
		const closingBack = closingTurn.find((face) => face.id === "back")!;
		expect(mean(openingFront.clipDepths)).toBeLessThan(mean(openingBack.clipDepths));
		expect(mean(closingBack.clipDepths)).toBeLessThan(mean(closingFront.clipDepths));
	});

	it("keeps the recovered 2% delay on Y scaling", () => {
		const start = sampleOriginalAppLaunchMotion(0, source, viewport);
		const delayed = sampleOriginalAppLaunchMotion(0.02, source, viewport);
		const moving = sampleOriginalAppLaunchMotion(0.03, source, viewport);

		expect(delayed.scaleY).toBe(start.scaleY);
		expect(moving.scaleY).toBeGreaterThan(start.scaleY);
	});

	it("rejects invalid capture geometry", () => {
		expect(() => sampleOriginalAppLaunchMotion(0, { ...source, width: 0 }, viewport)).toThrow(
			/source width/,
		);
		expect(() => sampleOriginalAppLaunchMotion(1.1, source, viewport)).toThrow(/progress/);
	});
});
