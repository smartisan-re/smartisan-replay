import { describe, expect, it } from "vitest";
import {
	originalAppLaunchFaces,
	sampleOriginalAppLaunchMotion,
} from "../animation/appLaunchMotion";
import { appLaunchPrismVertexData } from "./appLaunchRenderer";

const viewport = { width: 1080, height: 2340 };
const source = { x: 0, y: 120, width: 360, height: 428 };

describe("application-launch prism adapter", () => {
	it("assembles every physical face into one depth-bearing vertex stream", () => {
		const faces = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(0.35, source, viewport),
			viewport,
		);
		const prism = appLaunchPrismVertexData([...faces].reverse());
		const front = faces.find((face) => face.id === "front")!;
		const back = faces.find((face) => face.id === "back")!;

		expect(prism.positions).toHaveLength(6 * 4 * 2);
		expect(prism.clipDepths).toHaveLength(6 * 4);
		expect(prism.clipWs).toHaveLength(6 * 4);
		expect(Array.from(prism.clipWs).every((value) => value > 0)).toBe(true);
		const expected = [...front.corners, ...back.corners].flatMap((point) => [point.x, point.y]);
		for (const [index, value] of Array.from(prism.positions.slice(0, 16)).entries()) {
			expect(value).toBeCloseTo(expected[index]!, 4);
		}
	});

	it("rejects incomplete or duplicated physical topology", () => {
		const faces = originalAppLaunchFaces(
			sampleOriginalAppLaunchMotion(0.5, source, viewport),
			viewport,
		);

		expect(() => appLaunchPrismVertexData(faces.slice(1))).toThrow(/six unique faces/);
		expect(() => appLaunchPrismVertexData([...faces.slice(0, 5), faces[0]!])).toThrow(
			/six unique faces/,
		);
	});
});
