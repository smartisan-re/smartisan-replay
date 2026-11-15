import { Container, Graphics, Sprite, Texture } from "pixi.js";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
	DEFAULT_DESKTOP_LAYOUT,
	FOLDER_CELL_CONTENT_METRICS,
	createDesktopLayout,
} from "../layout/design";
import { launcherThemeRegistry } from "../theme/registry";
import {
	createOpenFolderView,
	createFolderPreview,
	createFolderTransitionPreview,
	folderChildClosedScale,
	folderPreviewRenderedIconSize,
	setFolderItemsClip,
	setFolderItemsClipBounds,
	updateFolderPreviewGraphic,
} from "./folderView";
import { createDirectThemeIconTextureResolver } from "./themeIconRenderer";

afterEach(() => vi.restoreAllMocks());

const icons = createDirectThemeIconTextureResolver(launcherThemeRegistry.defaultTheme.tokens.icon);

describe("folder preview graphic", () => {
	it("keeps opened-folder texture sizing below the animated spatial roots", () => {
		vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const view = createOpenFolderView(
			{ kind: "folder", id: "folder", name: "工具", children: [] },
			1,
			launcherThemeRegistry.defaultTheme,
		);
		const bookcaseTexture = view.bookcase.children[0];
		const coverTexture = view.cover.children[0];

		expect(bookcaseTexture).toBeInstanceOf(Sprite);
		expect(coverTexture).toBeInstanceOf(Sprite);
		expect(bookcaseTexture?.width).toBe(1080);
		expect(bookcaseTexture?.height).toBe(1356);
		expect(coverTexture?.width).toBe(1080);
		expect(coverTexture?.height).toBe(1356);

		view.bookcase.scale.set(0.25);
		view.cover.scale.set(0.5);
		expect(bookcaseTexture?.width).toBe(1080);
		expect(bookcaseTexture?.height).toBe(1356);
		expect(coverTexture?.width).toBe(1080);
		expect(coverTexture?.height).toBe(1356);
	});

	it("applies a theme-owned opened texture scale without changing its spatial root", () => {
		vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const baseTheme = launcherThemeRegistry.defaultTheme;
		const view = createOpenFolderView(
			{ kind: "folder", id: "folder", name: "工具", children: [] },
			1,
			{
				...baseTheme,
				assets: {
					...baseTheme.assets,
					folder: { ...baseTheme.assets.folder, openTextureScale: 0.89 },
				},
			},
		);
		const bookcaseTexture = view.bookcase.children[0];
		const coverTexture = view.cover.children[0];

		expect(bookcaseTexture?.width).toBeCloseTo(1080 * 0.89);
		expect(bookcaseTexture?.height).toBeCloseTo(1356 * 0.89);
		expect(coverTexture?.width).toBeCloseTo(1080 * 0.89);
		expect(coverTexture?.height).toBeCloseTo(1356 * 0.89);
		expect(view.bookcase.position).toMatchObject({ x: 540 });
		expect(view.cover.position.x).toBe(view.bookcase.position.x);
		expect(view.cover.position.y).toBe(view.bookcase.position.y);
	});

	it("updates folder clip geometry without rebuilding its graphics path", () => {
		const mask = new Graphics().rect(0, 0, 1, 1).fill(0xffffff);
		setFolderItemsClipBounds(mask, { x: 12, y: 34, width: 56, height: 78 });

		expect(mask.position).toMatchObject({ x: 12, y: 34 });
		expect(mask.scale).toMatchObject({ x: 56, y: 78 });
	});

	it("enables page clipping only for the stable opened-folder phase", () => {
		const itemsRoot = new Container();
		const itemsMask = new Graphics();

		setFolderItemsClip(itemsRoot, itemsMask, true);
		expect(itemsRoot.mask).toBe(itemsMask);
		expect(itemsMask.renderable).toBe(true);
		expect(itemsMask.includeInBuild).toBe(false);

		setFolderItemsClip(itemsRoot, itemsMask, false);
		expect(itemsRoot.mask).toBeUndefined();
		expect(itemsMask.renderable).toBe(false);
		expect(itemsMask.includeInBuild).toBe(true);
	});

	it("keeps a bookcase-only preview valid when closing", () => {
		const root = new Container();
		const bookcase = new Container();
		root.addChild(bookcase);

		expect(() =>
			updateFolderPreviewGraphic(root, undefined, 3, DEFAULT_DESKTOP_LAYOUT, icons),
		).not.toThrow();
		expect(root.children).toEqual([bookcase]);
	});

	it("replaces only icon children and retains the bookcase layer", () => {
		const root = new Container();
		const bookcase = new Container();
		const staleIcon = new Container();
		root.addChild(bookcase, staleIcon);

		updateFolderPreviewGraphic(root, undefined, 3, DEFAULT_DESKTOP_LAYOUT, icons);

		expect(root.children).toEqual([bookcase]);
		expect(staleIcon.destroyed).toBe(true);
	});

	it("uses total membership when refreshing a preview from a smaller page subset", () => {
		const root = new Container();
		const bookcase = new Container();
		root.addChild(bookcase);
		const pageItems = Array.from({ length: 3 }, (_, index) => ({
			id: `app-${index}`,
			name: `应用 ${index}`,
			iconUrl: `icon-${index + 9}.png`,
		}));
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);

		updateFolderPreviewGraphic(root, pageItems, 12, DEFAULT_DESKTOP_LAYOUT, icons);

		expect(root.children).toHaveLength(4);
		expect(textureFrom.mock.calls.map(([iconUrl]) => iconUrl)).toEqual([
			"icon-9.png",
			"icon-10.png",
			"icon-11.png",
		]);
		expect(root.children[1]?.position).toMatchObject({ x: -32, y: -52 });
	});

	it.each([4, 5])("keeps the %i-item transition preview surface-only", (itemCount) => {
		const theme = launcherThemeRegistry.defaultTheme;
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const folder = {
			kind: "folder" as const,
			id: "folder",
			name: "工具",
			children: Array.from({ length: itemCount }, (_, index) => ({
				id: `app-${index}`,
				name: `应用 ${index}`,
				iconUrl: `icon-${index}.png`,
			})),
		};

		const preview = createFolderTransitionPreview(folder, theme.modes[12], DEFAULT_DESKTOP_LAYOUT);

		expect(preview.children).toHaveLength(1);
		expect(textureFrom).toHaveBeenCalledTimes(1);
	});

	it.each([
		{ itemCount: 4, asset: "twoByTwo" as const },
		{ itemCount: 5, asset: "threeByThree" as const },
	])("selects the original $asset bookcase for $itemCount total items", ({ itemCount, asset }) => {
		const theme = launcherThemeRegistry.defaultTheme;
		const textureFrom = vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);
		const folder = {
			kind: "folder" as const,
			id: "folder",
			name: "工具",
			children: Array.from({ length: itemCount }, (_, index) => ({
				id: `app-${index}`,
				name: `应用 ${index}`,
				iconUrl: `icon-${index}.png`,
			})),
		};

		createFolderPreview(folder, theme.modes[12], DEFAULT_DESKTOP_LAYOUT, icons);

		expect(textureFrom.mock.calls[0]?.[0]).toBe(theme.modes[12].folderPreviews[asset]);
	});

	it.each([16, 20] as const)(
		"maps fixed MODE_9 folder children continuously into the MODE_%i closed preview",
		(mode) => {
			const layout = createDesktopLayout(mode);
			const root = new Container();
			root.addChild(new Container());
			vi.spyOn(Texture, "from").mockReturnValue(Texture.WHITE);

			updateFolderPreviewGraphic(
				root,
				[{ id: "calendar", name: "日历", iconUrl: "calendar.png" }],
				1,
				layout,
				icons,
			);

			const icon = root.children[1];
			expect(icon).toBeInstanceOf(Sprite);
			expect(icon?.width).toBeCloseTo(folderPreviewRenderedIconSize(layout, 1));
			expect(
				FOLDER_CELL_CONTENT_METRICS.iconSizeWithShadow * folderChildClosedScale(layout, 1),
			).toBeCloseTo(icon!.width);
		},
	);
});
