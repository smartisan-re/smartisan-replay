import { describe, expect, it } from "vitest";
import { DEFAULT_DESKTOP_LAYOUT, DESIGN_WIDTH, dockCellCenter } from "../layout/design";
import {
	dockDropArea,
	dockTargetCount,
	isPointInDockRegion,
	resolveDockDropIndex,
} from "./dockIntent";

const layout = DEFAULT_DESKTOP_LAYOUT;
const centerY = layout.dockTop + layout.dockHeight / 2;

describe("dock drag intent", () => {
	it("treats the full on-screen bottom band as the dock region", () => {
		expect(isPointInDockRegion(layout, { x: 20, y: layout.dockTop })).toBe(true);
		expect(isPointInDockRegion(layout, { x: DESIGN_WIDTH - 1, y: layout.dockBottom - 1 })).toBe(
			true,
		);
		expect(isPointInDockRegion(layout, { x: 20, y: layout.dockTop - 1 })).toBe(false);
		expect(isPointInDockRegion(layout, { x: -1, y: centerY })).toBe(false);
		expect(isPointInDockRegion(layout, { x: DESIGN_WIDTH, y: centerY })).toBe(false);
	});

	it("divides the trash-aware occupied area instead of choosing the nearest icon", () => {
		expect(dockDropArea(layout, 3, "left")).toEqual({
			left: 270,
			right: 1080,
			top: layout.dockTop,
			bottom: layout.dockBottom,
			spacing: 270,
		});
		expect(
			resolveDockDropIndex({
				layout,
				dragCenter: { x: 540, y: centerY },
				pointer: { x: 540, y: centerY },
				pointerStart: { x: 540, y: centerY },
				targetCount: 3,
				trashPlacement: "left",
			}),
		).toBe(1);
	});

	it("keeps a long-pressed dock item in its source slot until drag intent is armed", () => {
		expect(
			resolveDockDropIndex({
				layout,
				dragCenter: dockCellCenter(layout, 0, 3, "left"),
				pointer: { x: 552, y: centerY },
				pointerStart: { x: 540, y: centerY },
				targetCount: 3,
				trashPlacement: "left",
				sourceDockIndex: 1,
			}),
		).toBe(1);
	});

	it("arms reordering after the pointer leaves the source dead zone", () => {
		expect(
			resolveDockDropIndex({
				layout,
				dragCenter: dockCellCenter(layout, 0, 3, "left"),
				pointer: { x: 420, y: centerY },
				pointerStart: { x: 540, y: centerY },
				targetCount: 3,
				trashPlacement: "left",
				sourceDockIndex: 1,
			}),
		).toBe(0);
	});

	it("rejects the trash reservation and a brick whose center has not entered the dock", () => {
		const base = {
			layout,
			pointer: { x: 100, y: centerY },
			pointerStart: { x: 100, y: centerY },
			targetCount: 3,
			trashPlacement: "left" as const,
		};
		expect(resolveDockDropIndex({ ...base, dragCenter: { x: 100, y: centerY } })).toBeUndefined();
		expect(
			resolveDockDropIndex({
				...base,
				dragCenter: { x: 540, y: layout.dockTop - 1 },
			}),
		).toBeUndefined();
	});

	it("uses existing slots for a dock reorder and one prospective slot for a page item", () => {
		expect(dockTargetCount(2, 3, 1)).toBe(2);
		expect(dockTargetCount(2, 3, undefined)).toBe(3);
		expect(dockTargetCount(3, 3, undefined)).toBe(3);
	});

	it("keeps a lone dock item's drop area centered and full-width", () => {
		expect(dockDropArea(layout, 1, "center")).toEqual({
			left: 0,
			right: 1080,
			top: layout.dockTop,
			bottom: layout.dockBottom,
			spacing: 1080,
		});
	});
});
