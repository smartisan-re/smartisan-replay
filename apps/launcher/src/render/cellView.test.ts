import { Container, Texture } from "pixi.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import {
	FOLDER_CELL_CONTENT_METRICS,
	createDesktopLayout,
	type CellContentMetrics,
} from "../layout/design";
import { launcherThemeRegistry } from "../theme/registry";
import {
	attachCellView,
	createCellView,
	destroyCellView,
	setCellAppNameVisibility,
	styleFolderChildView,
} from "./cellView";
import type { SearchMagnifierRenderer, SearchMagnifierView } from "./searchMagnifier";
import { createDirectThemeIconTextureResolver } from "./themeIconRenderer";

afterEach(() => vi.restoreAllMocks());

const app: LauncherApp = { id: "calendar", name: "日历", iconUrl: "calendar.png" };
const folder: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [app],
};

function createView(
	item: LauncherApp | LauncherFolder,
	showAppName = true,
	contentMetrics?: Readonly<CellContentMetrics>,
) {
	vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
	const theme = launcherThemeRegistry.defaultTheme;
	const layout = createDesktopLayout(12);
	return createCellView(item, 0, theme, theme.modes[12], layout, {
		brickSurface: "none",
		contentMetrics,
		icons: createDirectThemeIconTextureResolver(theme.tokens.icon),
		showAppName,
	});
}

describe("Cell app-name presentation", () => {
	it.each([
		["app icon", app],
		["closed-folder preview", folder],
	] as const)("keeps the %s Cell fixed while switching its content from 8px to 0px", (_, item) => {
		const view = createView(item);
		const cellPosition = { ...view.spatial.position };

		expect(view.itemVisual.y).toBe(-8);
		expect(view.label.parent).toBe(view.unlockRoot);

		setCellAppNameVisibility(view, false);
		expect(view.itemVisual.y).toBe(0);
		expect(view.label.parent).toBeNull();
		expect(view.spatial.position).toEqual(cellPosition);

		setCellAppNameVisibility(view, true);
		expect(view.itemVisual.y).toBe(-8);
		expect(view.label.parent).toBe(view.unlockRoot);
		expect(view.unlockRoot.getChildIndex(view.label)).toBeLessThan(
			view.unlockRoot.getChildIndex(view.touchDownShade),
		);
		destroyCellView(view);
	});

	it("uses the same hidden-name rule for opened-folder children without restoring the label", () => {
		const view = createView(app, false, FOLDER_CELL_CONTENT_METRICS);

		styleFolderChildView(view);

		expect(view.itemVisual.y).toBe(0);
		expect(view.label.parent).toBeNull();
		expect(view.label.style.fontSize).toBe(FOLDER_CELL_CONTENT_METRICS.labelFontSize);
		destroyCellView(view);
	});

	it("destroys the detached label owned by a hidden-name Cell", () => {
		const view = createView(app, false);
		const destroyLabel = vi.spyOn(view.label, "destroy");

		expect(view.label.parent).toBeNull();
		destroyCellView(view);

		expect(destroyLabel).toHaveBeenCalledTimes(1);
		expect(destroyLabel).toHaveBeenCalledWith({ style: true });
	});
});

describe("Search Cell presentation", () => {
	it("keeps the sampled lens below both the page brick and original icon artwork", () => {
		vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const theme = launcherThemeRegistry.defaultTheme;
		const layout = createDesktopLayout(12);
		const magnifier = {
			mesh: new Container(),
			destroy: vi.fn(),
		} as unknown as SearchMagnifierView;
		const view = createCellView(
			{ id: "search", name: "搜索", iconUrl: "search.png" },
			0,
			theme,
			theme.modes[12],
			layout,
			{
				brickSurface: "page",
				icons: createDirectThemeIconTextureResolver(theme.tokens.icon),
				searchMagnifierRenderer: {
					create: () => magnifier,
				} as SearchMagnifierRenderer,
			},
		);

		expect(magnifier.mesh.parent).toBe(view.brickUnlockRoot);
		expect(view.brickUnlockRoot.getChildIndex(magnifier.mesh)).toBeLessThan(
			view.brickUnlockRoot.getChildIndex(view.brickRoot),
		);
		const dragLayer = new Container();
		attachCellView(view, dragLayer);
		expect(dragLayer.getChildIndex(view.brickContainer)).toBeLessThan(
			dragLayer.getChildIndex(view.container),
		);
		view.brickRoot.visible = false;
		expect(magnifier.mesh.parent).toBe(view.brickUnlockRoot);
		destroyCellView(view);
		expect(magnifier.destroy).toHaveBeenCalledOnce();
	});
});
