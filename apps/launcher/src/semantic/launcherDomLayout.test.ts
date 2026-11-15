import { describe, expect, it } from "vitest";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import { DEFAULT_DESKTOP_LAYOUT, fitDesignViewport } from "../layout/design";
import { createLauncherDomLayout, createLauncherSemanticProjection } from "./launcherDomLayout";
import { createLauncherSemanticSnapshot } from "./launcherSemantic";

const calculator: LauncherApp = {
	id: "calculator",
	name: "计算器",
	iconUrl: "calculator.png",
};
const notes: LauncherApp = { id: "notes", name: "便签", iconUrl: "notes.png" };
const folder: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [calculator, notes],
};

describe("launcher DOM layout", () => {
	it("uses the resolved desktop, Dock and folder slot geometry", () => {
		const layout = DEFAULT_DESKTOP_LAYOUT;
		const transform = fitDesignViewport(1280, 720, layout.viewport);
		const domLayout = createLauncherDomLayout(layout, 2, transform);

		expect(domLayout.viewport).toEqual(layout.viewport);
		expect(domLayout.transform).toEqual(transform);
		expect(domLayout.desktopCellRects[0]).toEqual({
			x: 0,
			y: layout.gridTop,
			width: layout.cellWidth,
			height: layout.cellHeight,
		});
		expect(domLayout.dockCellRects).toEqual([
			{ x: 0, y: layout.dockTop, width: 540, height: layout.dockHeight },
			{ x: 540, y: layout.dockTop, width: 540, height: layout.dockHeight },
		]);
		expect(domLayout.folder.cellRects[0]).toEqual({
			x: 0,
			y: 0,
			width: layout.folder.pageClip.width / layout.folder.gridColumns,
			height: layout.folder.pageClip.height / layout.folder.gridRows,
		});
	});

	it("keeps semantics and fitted presentation in separate projection members", () => {
		const snapshot = createLauncherSemanticSnapshot({
			pages: [[calculator, folder]],
			pageIndex: 0,
			dock: [notes],
			interactionPhase: "idle",
			applicationObscured: false,
			visualAppNamesShown: true,
		});
		const transform = fitDesignViewport(1080, 2340, DEFAULT_DESKTOP_LAYOUT.viewport);
		const projection = createLauncherSemanticProjection(
			snapshot,
			DEFAULT_DESKTOP_LAYOUT,
			transform,
		);

		expect(projection.snapshot).toBe(snapshot);
		expect(projection.layout.transform).toEqual({ scale: 1, x: 0, y: 0 });
		expect(projection.layout.dockCellRects).toHaveLength(1);
		expect(projection.layout.desktopCellRects).toHaveLength(DEFAULT_DESKTOP_LAYOUT.mode.capacity);
	});
});
