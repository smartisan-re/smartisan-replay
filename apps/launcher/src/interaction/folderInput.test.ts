import { describe, expect, it } from "vitest";
import {
	DEFAULT_DESKTOP_LAYOUT,
	createDesktopLayout,
	folderOpenInputBounds,
} from "../layout/design";
import {
	folderInputPolicy,
	folderPointerScope,
	isPointInClosingFolderSource,
	isPointInOpenFolderInput,
} from "./folderInput";

describe("folder input policy", () => {
	it("lets opening be interrupted without exposing child actions", () => {
		expect(folderInputPolicy("opening")).toEqual({
			hitScope: "none",
		});
	});

	it("lets closing page but only hit the source folder", () => {
		expect(folderInputPolicy("closing")).toEqual({
			hitScope: "source",
		});
	});

	it("only exposes folder children in the stable open phase", () => {
		expect(folderInputPolicy("open")).toEqual({
			hitScope: "children",
		});
	});

	it("locks child and desktop input while returning to the first page", () => {
		expect(folderInputPolicy("returning")).toEqual({
			hitScope: "none",
		});
		expect(folderPointerScope("returning", true)).toBe("folder-overlay");
		expect(folderPointerScope("returning", false)).toBe("folder-overlay");
	});

	it("gives the unobscured desktop its full input policy", () => {
		expect(folderInputPolicy(undefined)).toEqual({
			hitScope: "desktop",
		});
	});

	it("routes only stable open-panel gestures to folder paging", () => {
		expect(folderPointerScope("open", true)).toBe("folder-page");
		expect(folderPointerScope("open", false)).toBe("folder-overlay");
		expect(folderPointerScope("opening", true)).toBe("folder-overlay");
		expect(folderPointerScope("opening", false)).toBe("folder-overlay");
		expect(folderPointerScope("closing", true)).toBe("desktop");
		expect(folderPointerScope(undefined, true)).toBe("desktop");
	});

	it("uses the resolved input guard without widening its other three edges", () => {
		const bounds = folderOpenInputBounds({ openInputTopInset: 125 / 1356 });
		expect(isPointInOpenFolderInput({ x: 110, y: 617 }, bounds)).toBe(true);
		expect(isPointInOpenFolderInput({ x: 969, y: 1697 }, bounds)).toBe(true);
		expect(isPointInOpenFolderInput({ x: 970, y: 1698 }, bounds)).toBe(false);
		expect(isPointInOpenFolderInput({ x: 109, y: 617 }, bounds)).toBe(false);
		expect(isPointInOpenFolderInput({ x: 540, y: 616 }, bounds)).toBe(false);
	});

	it("uses the source area's own Page or Dock height while a folder closes", () => {
		const center = { x: 540, y: 1800 };
		expect(
			isPointInClosingFolderSource(
				DEFAULT_DESKTOP_LAYOUT,
				{ x: 540, y: center.y - DEFAULT_DESKTOP_LAYOUT.cellHeight / 2 },
				center,
				"page",
				3,
			),
		).toBe(true);
		expect(
			isPointInClosingFolderSource(
				DEFAULT_DESKTOP_LAYOUT,
				{ x: 540, y: center.y - DEFAULT_DESKTOP_LAYOUT.dockHeight / 2 },
				center,
				"dock",
				3,
			),
		).toBe(true);
		expect(
			isPointInClosingFolderSource(
				DEFAULT_DESKTOP_LAYOUT,
				{ x: 540, y: center.y - DEFAULT_DESKTOP_LAYOUT.dockHeight / 2 - 1 },
				center,
				"dock",
				3,
			),
		).toBe(false);
	});

	it("uses the resting Dock slot width instead of the desktop column width", () => {
		const layout = createDesktopLayout(20);
		const center = { x: 540, y: layout.dockTop + layout.dockHeight / 2 };
		// MODE_20 has 270px page columns, while three resting Dock items divide
		// the complete 1080px band into 360px source slots.
		expect(
			isPointInClosingFolderSource(layout, { x: center.x + 170, y: center.y }, center, "dock", 3),
		).toBe(true);
		expect(
			isPointInClosingFolderSource(layout, { x: center.x + 181, y: center.y }, center, "dock", 3),
		).toBe(false);
	});
});
