export const LAUNCHER_TEXTURE_RESOLUTIONS = ["720p", "1080p", "1440p"] as const;
export type LauncherTextureResolution = (typeof LAUNCHER_TEXTURE_RESOLUTIONS)[number];
export type LauncherDensityMode = 1 | 2 | 3;

/** Source: 8.5.3 `ResourceValue.p.b()` maps density modes 1/2/3 in this order. */
export function launcherTextureResolutionForDensityMode(
	densityMode: LauncherDensityMode,
): LauncherTextureResolution {
	if (densityMode === 1) return "720p";
	if (densityMode === 2) return "1080p";
	if (densityMode === 3) return "1440p";
	throw new RangeError(`Unknown Launcher density mode ${String(densityMode)}`);
}

export interface LauncherViewportSize {
	readonly width: number;
	readonly height: number;
}

export interface LauncherCameraGeometry {
	readonly center: Readonly<{ x: number; y: number }>;
	readonly z: number;
	readonly nearDistance: number;
	readonly farDistance: number;
}

/**
 * Source: `assets/layout/portrait/2340x1080/global.xml` declares the original
 * Launcher's logical window as 1080 × 2340 for this device resource profile.
 * These exports remain default-profile aliases for tests and compatibility;
 * active scene code must read its resolved `DesktopLayout.viewport` instead.
 */
const CURRENT_DEVICE_VIEWPORT = { width: 1080, height: 2340 } as const;
export const DESIGN_WIDTH = CURRENT_DEVICE_VIEWPORT.width;
export const DESIGN_HEIGHT = CURRENT_DEVICE_VIEWPORT.height;

export interface PhoneSystemBarProfile {
	statusBarHeight: number;
	navigationBarHeight: number;
	navigationBarVisible: boolean;
}

export interface DesktopVerticalLayout {
	statusBarHeight: number;
	navigationBarHeight: number;
	navigationBarVisible: boolean;
	contentBottom: number;
	cellHeight: number;
	gridTop: number;
	gridHeight: number;
	dockTop: number;
	dockHeight: number;
	dockBottom: number;
}

export const LAUNCHER_GRID_MODES = [9, 12, 16, 20] as const;
export type LauncherGridMode = (typeof LAUNCHER_GRID_MODES)[number];
export type FolderPreviewGridSize = 2 | 3;

export interface FolderPreviewGeometry {
	readonly iconSideLength: number;
	readonly horizontalGap: number;
	readonly verticalGap: number;
	readonly leftMargin: number;
	readonly topMargin: number;
}

export interface FolderOpenSurfaceGeometry {
	readonly openTextureScale?: number;
	readonly openContentClipInsets?: Readonly<{
		top: number;
		right: number;
		bottom: number;
		left: number;
	}>;
	readonly openInputTopInset?: number;
}

export interface FolderOpenBounds {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

export interface TrashGeometry {
	readonly width: number;
	readonly height: number;
	readonly displayHeight: number;
	readonly floatUpHeight: number;
	readonly reactionWidth: number;
	readonly reactionHeight: number;
}

export interface DesktopModeProfile {
	readonly id: LauncherGridMode;
	readonly columns: number;
	readonly rows: number;
	readonly capacity: number;
	readonly dockCapacity: number;
	readonly baseDockHeight: number;
	readonly iconSize: number;
	readonly iconSizeWithShadow: number;
	readonly iconOffsetY: number;
	readonly iconOffsetYWithoutAppName: number;
	readonly labelFontSize: number;
	readonly labelCenterOffsetY: number;
	readonly folderPreview: Readonly<Record<FolderPreviewGridSize, FolderPreviewGeometry>>;
	readonly folderAnimation: {
		readonly previewOpenScale: number;
		readonly previewTargetOffsetY: number;
	};
	readonly longPressGaussian: {
		readonly radius: number;
		readonly targetWidth: number;
		readonly passPairs: number;
	};
	readonly searchMagnifier: Readonly<{
		stencilRadius: number;
		uvRadius: number;
		xOffset: number;
		yOffset: number;
		bottomVisibilityMargin: number;
	}>;
	readonly trash: TrashGeometry;
}

export interface LauncherFolderProfile {
	readonly bookcaseWidth: number;
	readonly bookcaseHeight: number;
	readonly pageMarginX: number;
	readonly pageMarginY: number;
	readonly dotY: number;
	readonly titleY: number;
	readonly titleFontSize: number;
	readonly gridColumns: number;
	readonly gridRows: number;
	readonly cellContentMetrics: Readonly<CellContentMetrics>;
}

export interface LauncherPageDotProfile {
	readonly size: number;
	readonly spacing: number;
	readonly maskRadius: number;
}

export interface LauncherDeviceProfile {
	readonly id: string;
	readonly viewport: Readonly<LauncherViewportSize>;
	readonly densityMode: LauncherDensityMode;
	readonly systemBars: Readonly<PhoneSystemBarProfile>;
	readonly modeProfiles: Readonly<Record<LauncherGridMode, DesktopModeProfile>>;
	readonly folder: Readonly<LauncherFolderProfile>;
	readonly pageDots: Readonly<LauncherPageDotProfile>;
	readonly camera: Readonly<Omit<LauncherCameraGeometry, "center">>;
}

export interface ResolvedFolderGeometry extends LauncherFolderProfile {
	readonly viewport: Readonly<LauncherViewportSize>;
	readonly bookcaseTop: number;
	readonly pageClip: Readonly<FolderOpenBounds>;
	readonly pageStride: number;
}

// Source: Launcher `assets/layout/portrait/values-xxhdpi/MODE_{9,12,16,20}/layout.xml`
// supplies `blur_radius` and `blur_width`. `CellGaussianPart.e()` uses that width
// as the local RenderTarget width, while `GaussianBlurEffectMaterial.e()` runs
// three horizontal/vertical pass pairs.

export type CellContentMetrics = Pick<
	DesktopModeProfile,
	| "iconSize"
	| "iconSizeWithShadow"
	| "iconOffsetY"
	| "iconOffsetYWithoutAppName"
	| "labelFontSize"
	| "labelCenterOffsetY"
>;

/**
 * Selects the original Cell-local Y offset without changing slot geometry.
 * Source: `Cell.a(int)` reads `icon_offset_y` while `Cell.h1()` is true and
 * `icon_offset_y_without_app_name` otherwise.
 */
export function cellIconOffsetY(metrics: Readonly<CellContentMetrics>, showAppName: boolean) {
	return showAppName ? metrics.iconOffsetY : metrics.iconOffsetYWithoutAppName;
}

export interface DesktopLayout extends DesktopVerticalLayout {
	readonly deviceProfile: Readonly<LauncherDeviceProfile>;
	readonly viewport: Readonly<LauncherViewportSize>;
	readonly camera: Readonly<LauncherCameraGeometry>;
	readonly folder: Readonly<ResolvedFolderGeometry>;
	readonly pageDots: Readonly<LauncherPageDotProfile>;
	readonly mode: DesktopModeProfile;
	readonly cellWidth: number;
	readonly pageSurfaceBounds: Readonly<{ x: number; y: number; width: number; height: number }>;
	readonly desktopDotY: number;
}

/**
 * Keeps lifted-shadow sizing provenance explicit. Reachable phone branches use
 * the parsed Launcher layout family. A theme-asset frame is reserved for an
 * explicit adaptation whose retained bitmap has a different authored frame;
 * its exact shadow-canvas and transparent-opening dimensions live in the
 * owning pack.
 */
export type CellLiftShadowGeometry =
	| Readonly<{
			source: "launcher-layout";
			family: "standard" | "transparent";
	  }>
	| Readonly<{
			source: "theme-assets";
			imageWidth: number;
			imageHeight: number;
			contentWidth: number;
			contentHeight: number;
	  }>;

interface CellLiftShadowSourceMetrics {
	readonly contentWidth: number;
	readonly imageWidth: number;
	readonly standard: Readonly<{ contentHeight: number; imageHeight: number }>;
	readonly transparent: Readonly<{ contentHeight: number; imageHeight: number }>;
}

/**
 * Source: Launcher
 * `assets/layout/portrait/2340x1080/MODE_{9,12,16,20}/layout.xml` fields
 * `cell_up_shadow_image_{width,height,content_width,content_height}` and their
 * `_trans` height variants. `CellHelperUtils.b(Cell)` multiplies the active
 * runtime Cell bounds by these image/content ratios; it does not display the
 * PNG at its encoded pixel dimensions.
 */
const CELL_LIFT_SHADOW_SOURCE_METRICS = {
	9: {
		contentWidth: 360,
		imageWidth: 468,
		standard: { contentHeight: 520, imageHeight: 676 },
		transparent: { contentHeight: 480, imageHeight: 624 },
	},
	12: {
		contentWidth: 360,
		imageWidth: 468,
		standard: { contentHeight: 420, imageHeight: 564 },
		transparent: { contentHeight: 400, imageHeight: 544 },
	},
	16: {
		contentWidth: 270,
		imageWidth: 374,
		standard: { contentHeight: 416, imageHeight: 578 },
		transparent: { contentHeight: 458, imageHeight: 624 },
	},
	20: {
		contentWidth: 270,
		imageWidth: 374,
		standard: { contentHeight: 346, imageHeight: 478 },
		transparent: { contentHeight: 458, imageHeight: 624 },
	},
} as const satisfies Record<LauncherGridMode, CellLiftShadowSourceMetrics>;

export function cellLiftShadowSize(
	layout: Readonly<DesktopLayout>,
	geometry: CellLiftShadowGeometry,
) {
	if (geometry.source === "theme-assets") {
		return {
			width: (layout.cellWidth * geometry.imageWidth) / geometry.contentWidth,
			height: (layout.cellHeight * geometry.imageHeight) / geometry.contentHeight,
		};
	}

	const mode = CELL_LIFT_SHADOW_SOURCE_METRICS[layout.mode.id];
	const vertical = mode[geometry.family];
	return {
		width: (layout.cellWidth * mode.imageWidth) / mode.contentWidth,
		height: (layout.cellHeight * vertical.imageHeight) / vertical.contentHeight,
	};
}

/**
 * Source:
 * - Launcher `com.smartisanos.launcher.b0.b.e()` resolves Android's
 *   `android:dimen/status_bar_height`; `Constants.initLayoutParams()` uses
 *   that runtime value before considering its layout-asset fallback.
 * - This ROM's `framework-res/res/values/dimens.xml` defines
 *   `status_bar_height = 120px` and `status_bar_height_portrait = 120px`.
 * - Launcher `res/values-sw432dp-2340x1080/integers.xml`:
 *   navigation_bar_height = 90px.
 * - `assets/layout/portrait/2340x1080/global.xml` supplies only the 72px
 *   fallback used when Android cannot resolve the framework dimension.
 *
 * Do not substitute Launcher's unrelated `status_bar_h = 80px` app resource:
 * the recovered runtime path never reads it for desktop layout.
 *
 * The original runtime supports both branches through
 * `Constants.IS_NAVIGATION_BAR`. This replica's active device profile selects
 * the 90px inset branch so Launcher can draw the recovered navigation surface.
 * Android SystemUI's buttons/gesture affordance are intentionally outside the
 * Web replica; `navigationBarVisible` controls only the reserved inset and the
 * Launcher-owned background mesh.
 */
export const PHONE_SYSTEM_BARS: Readonly<PhoneSystemBarProfile> = {
	statusBarHeight: 120,
	navigationBarHeight: 90,
	navigationBarVisible: true,
};

/**
 * Source: the four original files at
 * `assets/layout/portrait/2340x1080/MODE_{9,12,16,20}/layout.xml`.
 * Values are kept together because the original mode switch changes geometry,
 * icon metrics, Dock capacity and trash hit geometry as one unit.
 * `Constants.getFolderAnimationModulus()` supplies the other mode-dependent
 * pair: MODE_9/12 use preview scale 5.4, MODE_16/20 use 7.5, and both families
 * move the transition preview 70px below the open bookcase center.
 */
export const DESKTOP_MODE_PROFILES = {
	9: {
		id: 9,
		columns: 3,
		rows: 3,
		capacity: 9,
		dockCapacity: 3,
		baseDockHeight: 522,
		iconSize: 192,
		iconSizeWithShadow: 246,
		iconOffsetY: 8,
		iconOffsetYWithoutAppName: 0,
		labelFontSize: 36,
		labelCenterOffsetY: 131,
		folderPreview: {
			2: {
				iconSideLength: 70,
				horizontalGap: -6,
				verticalGap: 20,
				leftMargin: 56,
				topMargin: 30,
			},
			3: {
				iconSideLength: 44,
				horizontalGap: 0,
				verticalGap: 16,
				leftMargin: 57,
				topMargin: 29,
			},
		},
		folderAnimation: { previewOpenScale: 5.4, previewTargetOffsetY: 70 },
		longPressGaussian: { radius: 20, targetWidth: 102, passPairs: 3 },
		// Source: 8.5.3 MODE_9 layout.xml + Cell.q1() default 60px threshold.
		searchMagnifier: {
			stencilRadius: 70,
			uvRadius: 150,
			xOffset: -15,
			yOffset: 35,
			bottomVisibilityMargin: 60,
		},
		trash: {
			width: 225,
			height: 297,
			displayHeight: 123,
			floatUpHeight: 75,
			reactionWidth: 280,
			reactionHeight: 500,
		},
	},
	12: {
		id: 12,
		columns: 3,
		rows: 4,
		capacity: 12,
		dockCapacity: 3,
		baseDockHeight: 420,
		iconSize: 192,
		iconSizeWithShadow: 246,
		iconOffsetY: 8,
		iconOffsetYWithoutAppName: 0,
		labelFontSize: 36,
		labelCenterOffsetY: 131,
		folderPreview: {
			2: {
				iconSideLength: 70,
				horizontalGap: -6,
				verticalGap: 20,
				leftMargin: 56,
				topMargin: 30,
			},
			3: {
				iconSideLength: 44,
				horizontalGap: 0,
				verticalGap: 16,
				leftMargin: 57,
				topMargin: 29,
			},
		},
		folderAnimation: { previewOpenScale: 5.4, previewTargetOffsetY: 70 },
		longPressGaussian: { radius: 20, targetWidth: 102, passPairs: 3 },
		// Source: 8.5.3 MODE_12 layout.xml + Cell.q1() 3×4 100px threshold.
		searchMagnifier: {
			stencilRadius: 70,
			uvRadius: 150,
			xOffset: -15,
			yOffset: 35,
			bottomVisibilityMargin: 100,
		},
		trash: {
			width: 225,
			height: 297,
			displayHeight: 123,
			floatUpHeight: 75,
			reactionWidth: 280,
			reactionHeight: 500,
		},
	},
	16: {
		id: 16,
		columns: 4,
		rows: 4,
		capacity: 16,
		dockCapacity: 4,
		baseDockHeight: 416,
		iconSize: 138,
		iconSizeWithShadow: 178,
		iconOffsetY: 8,
		iconOffsetYWithoutAppName: 0,
		labelFontSize: 30,
		labelCenterOffsetY: 100,
		folderPreview: {
			2: {
				iconSideLength: 50,
				horizontalGap: -2,
				verticalGap: 15,
				leftMargin: 40,
				topMargin: 23,
			},
			3: {
				iconSideLength: 32,
				horizontalGap: 0,
				verticalGap: 11,
				leftMargin: 41,
				topMargin: 21,
			},
		},
		folderAnimation: { previewOpenScale: 7.5, previewTargetOffsetY: 70 },
		longPressGaussian: { radius: 20, targetWidth: 77, passPairs: 3 },
		// Source: 8.5.3 MODE_16 layout.xml + Cell.q1() default 60px threshold.
		searchMagnifier: {
			stencilRadius: 51,
			uvRadius: 102,
			xOffset: -12,
			yOffset: 26,
			bottomVisibilityMargin: 60,
		},
		trash: {
			width: 179,
			height: 238,
			displayHeight: 102,
			floatUpHeight: 60,
			reactionWidth: 220,
			reactionHeight: 400,
		},
	},
	20: {
		id: 20,
		columns: 4,
		rows: 5,
		capacity: 20,
		dockCapacity: 4,
		baseDockHeight: 352,
		iconSize: 138,
		iconSizeWithShadow: 178,
		iconOffsetY: 8,
		iconOffsetYWithoutAppName: 0,
		labelFontSize: 30,
		labelCenterOffsetY: 100,
		folderPreview: {
			2: {
				iconSideLength: 50,
				horizontalGap: -2,
				verticalGap: 15,
				leftMargin: 40,
				topMargin: 23,
			},
			3: {
				iconSideLength: 32,
				horizontalGap: 0,
				verticalGap: 11,
				leftMargin: 41,
				topMargin: 21,
			},
		},
		folderAnimation: { previewOpenScale: 7.5, previewTargetOffsetY: 70 },
		longPressGaussian: { radius: 20, targetWidth: 77, passPairs: 3 },
		// Source: 8.5.3 MODE_20 layout.xml + Cell.q1() 4×5 150px threshold.
		searchMagnifier: {
			stencilRadius: 51,
			uvRadius: 102,
			xOffset: -12,
			yOffset: 26,
			bottomVisibilityMargin: 150,
		},
		trash: {
			width: 179,
			height: 238,
			displayHeight: 102,
			floatUpHeight: 60,
			reactionWidth: 220,
			reactionHeight: 400,
		},
	},
} as const satisfies Record<LauncherGridMode, DesktopModeProfile>;

/**
 * Source: Launcher `Constants.initLayoutProperty()` stores the folder layout
 * under key 8 with `l.a(resources, 9, ..., "_folder")`; the parser first tries
 * every field's `_folder` key and falls back to its unsuffixed MODE_9 value.
 * `FolderPage.a()` requests that key for every child Cell. The icon node uses
 * `icon_size_with_shadow_folder=216`, while its cached source texture was
 * authored for MODE_9's `icon_size_with_shadow=246`; the original therefore
 * scales the same complete icon/shadow canvas to 216px. The 192px core remains
 * useful as the visible artwork size inside that canvas, but the Pixi icon node
 * must consume the complete 216px texture geometry. `text_font_size_folder=27`
 * and `name_off_set_y_folder=-108` replace the desktop label metrics
 * independently.
 */
const FOLDER_ICON_SIZE_WITH_SHADOW = 216;

export const FOLDER_CELL_CONTENT_METRICS: Readonly<CellContentMetrics> = {
	iconSize:
		(DESKTOP_MODE_PROFILES[9].iconSize * FOLDER_ICON_SIZE_WITH_SHADOW) /
		DESKTOP_MODE_PROFILES[9].iconSizeWithShadow,
	iconSizeWithShadow: FOLDER_ICON_SIZE_WITH_SHADOW,
	iconOffsetY: DESKTOP_MODE_PROFILES[9].iconOffsetY,
	// Source: MODE_9 `_folder` has no override, so `LayoutPropertyParser`
	// falls back to MODE_9 `icon_offset_y_without_app_name=0`.
	iconOffsetYWithoutAppName: DESKTOP_MODE_PROFILES[9].iconOffsetYWithoutAppName,
	labelFontSize: 27,
	labelCenterOffsetY: 108,
};

/** User-selected default; the current Launcher ROM exposes MODE_12 and MODE_20. */
export const DEFAULT_LAUNCHER_GRID_MODE: LauncherGridMode = 20;

/**
 * Ports the phone branch of `Constants.initCellSize()` and
 * `Constants.formatCellHeight()`:
 *
 * 1. reserve the runtime status bar, optional navigation bar, and XML dock;
 * 2. divide the remaining page height between the rows;
 * 3. round the row height, force it even, and transfer the remainder to Dock.
 */
export function deriveDesktopVerticalLayout(
	profile: Readonly<PhoneSystemBarProfile>,
	windowHeight: number = DESIGN_HEIGHT,
	rowCount: number = DESKTOP_MODE_PROFILES[DEFAULT_LAUNCHER_GRID_MODE].rows,
	baseDockHeight: number = DESKTOP_MODE_PROFILES[DEFAULT_LAUNCHER_GRID_MODE].baseDockHeight,
): DesktopVerticalLayout {
	const navigationInset = profile.navigationBarVisible ? profile.navigationBarHeight : 0;
	const contentBottom = windowHeight - navigationInset;
	const availablePageHeight = contentBottom - profile.statusBarHeight - baseDockHeight;
	const roundedCellHeight = Math.round(availablePageHeight / rowCount);
	const cellHeight = roundedCellHeight % 2 === 0 ? roundedCellHeight : roundedCellHeight - 1;
	const gridHeight = cellHeight * rowCount;
	const dockHeight = baseDockHeight + availablePageHeight - gridHeight;
	const gridTop = profile.statusBarHeight;
	const dockTop = gridTop + gridHeight;

	return {
		statusBarHeight: profile.statusBarHeight,
		navigationBarHeight: profile.navigationBarHeight,
		navigationBarVisible: profile.navigationBarVisible,
		contentBottom,
		cellHeight,
		gridTop,
		gridHeight,
		dockTop,
		dockHeight,
		dockBottom: contentBottom,
	};
}

export function createDesktopLayout(
	mode: LauncherGridMode,
	deviceProfile: Readonly<LauncherDeviceProfile> = DEFAULT_LAUNCHER_DEVICE_PROFILE,
): DesktopLayout {
	const modeProfile = deviceProfile.modeProfiles[mode];
	const vertical = deriveDesktopVerticalLayout(
		deviceProfile.systemBars,
		deviceProfile.viewport.height,
		modeProfile.rows,
		modeProfile.baseDockHeight,
	);
	const folder = resolveFolderGeometry(deviceProfile);
	return {
		...vertical,
		deviceProfile,
		viewport: deviceProfile.viewport,
		camera: {
			center: {
				x: deviceProfile.viewport.width / 2,
				y: deviceProfile.viewport.height / 2,
			},
			...deviceProfile.camera,
		},
		folder,
		pageDots: deviceProfile.pageDots,
		mode: modeProfile,
		cellWidth: deviceProfile.viewport.width / modeProfile.columns,
		pageSurfaceBounds: {
			x: 0,
			y: vertical.gridTop,
			width: deviceProfile.viewport.width,
			height: vertical.gridHeight,
		},
		desktopDotY: vertical.dockTop + vertical.dockHeight * 0.1,
	};
}

/*
 * Source: `CellOnPage` (`view/i0/h.java`) creates every normal brick mesh with
 * `layoutProperty.cell_width × layoutProperty.cell_height`. Its selected
 * `backN.png` texture is therefore stretched to the runtime Cell bounds, which
 * also change when Android's navigation bar consumes 90px.
 *
 * MODE_9's `cell_up_shadow_image_content_height = 520` belongs only to lifted
 * shadow calibration; it is not a second, fixed normal-brick height.
 */
export const FOLDER_BOOKCASE_WIDTH = 1080;
export const FOLDER_BOOKCASE_HEIGHT = 1356;
export const FOLDER_BOOKCASE_TOP = (DESIGN_HEIGHT - FOLDER_BOOKCASE_HEIGHT) / 2;
export const FOLDER_PAGE_MARGIN_X = 110;
export const FOLDER_PAGE_MARGIN_Y = 642;
export const FOLDER_DOT_Y = 1757;
export const PAGE_DOT_SIZE = 21;
export const PAGE_DOT_SPACING = 9;
export const PAGE_DOT_MASK_RADIUS = 7;
/**
 * Source: MODE_9 phone `layout.xml` supplies `folder_title_location_y=253`
 * and `folder_text_font_size=29`; `d0.i()` doubles only the opened-folder
 * title size. Child geometry comes from the parsed `_folder` metrics above.
 */
export const FOLDER_TITLE_Y = 253;
export const FOLDER_TITLE_FONT_SIZE = 58;
export const FOLDER_CHILD_LABEL_Y = FOLDER_CELL_CONTENT_METRICS.labelCenterOffsetY;
export const FOLDER_CHILD_LABEL_FONT_SIZE = FOLDER_CELL_CONTENT_METRICS.labelFontSize;
export const FOLDER_GRID_COLUMNS = 3;
export const FOLDER_GRID_ROWS = 3;

/**
 * Source profile currently reproduced by the scene. The layout path and
 * `density_mode=2` come from `assets/layout/portrait/2340x1080/global.xml`;
 * `ResourceValue.p.b()` maps mode 2 to the `Textures/1080p` family. The system
 * bar and camera provenance is documented above and in `layout/spatial.ts`.
 */
export const PHONE_1080X2340_DEVICE_PROFILE: Readonly<LauncherDeviceProfile> = {
	id: "phone-1080x2340-density-2",
	viewport: CURRENT_DEVICE_VIEWPORT,
	densityMode: 2,
	systemBars: PHONE_SYSTEM_BARS,
	modeProfiles: DESKTOP_MODE_PROFILES,
	folder: {
		bookcaseWidth: FOLDER_BOOKCASE_WIDTH,
		bookcaseHeight: FOLDER_BOOKCASE_HEIGHT,
		pageMarginX: FOLDER_PAGE_MARGIN_X,
		pageMarginY: FOLDER_PAGE_MARGIN_Y,
		dotY: FOLDER_DOT_Y,
		titleY: FOLDER_TITLE_Y,
		titleFontSize: FOLDER_TITLE_FONT_SIZE,
		gridColumns: FOLDER_GRID_COLUMNS,
		gridRows: FOLDER_GRID_ROWS,
		cellContentMetrics: FOLDER_CELL_CONTENT_METRICS,
	},
	pageDots: {
		size: PAGE_DOT_SIZE,
		spacing: PAGE_DOT_SPACING,
		maskRadius: PAGE_DOT_MASK_RADIUS,
	},
	camera: {
		z: 3800,
		nearDistance: 2000,
		farDistance: 6000,
	},
};

export const DEFAULT_LAUNCHER_DEVICE_PROFILE = PHONE_1080X2340_DEVICE_PROFILE;

function resolveFolderGeometry(
	deviceProfile: Readonly<LauncherDeviceProfile>,
): Readonly<ResolvedFolderGeometry> {
	const { folder, viewport } = deviceProfile;
	const pageClip = {
		x: folder.pageMarginX,
		y: folder.pageMarginY,
		width: viewport.width - folder.pageMarginX * 2,
		height: viewport.height - folder.pageMarginY * 2,
	};
	return {
		...folder,
		viewport,
		bookcaseTop: (viewport.height - folder.bookcaseHeight) / 2,
		pageClip,
		pageStride: pageClip.width,
	};
}

export const DEFAULT_DESKTOP_LAYOUT = createDesktopLayout(DEFAULT_LAUNCHER_GRID_MODE);
/** Default-mode aliases are for mode-independent renderers and test fixtures, not active scene state. */
export const DESKTOP_VERTICAL_LAYOUT = DEFAULT_DESKTOP_LAYOUT;
export const FOLDER_PAGE_CLIP = DEFAULT_DESKTOP_LAYOUT.folder.pageClip;
export const FOLDER_PAGE_STRIDE = DEFAULT_DESKTOP_LAYOUT.folder.pageStride;
export const CELL_WIDTH = DEFAULT_DESKTOP_LAYOUT.cellWidth;
export const CELL_HEIGHT = DEFAULT_DESKTOP_LAYOUT.cellHeight;
export const GRID_TOP = DEFAULT_DESKTOP_LAYOUT.gridTop;
export const DOCK_TOP = DEFAULT_DESKTOP_LAYOUT.dockTop;
export const DOCK_HEIGHT = DEFAULT_DESKTOP_LAYOUT.dockHeight;
export const DOCK_BOTTOM = DEFAULT_DESKTOP_LAYOUT.dockBottom;
export const DESKTOP_DOT_Y = DEFAULT_DESKTOP_LAYOUT.desktopDotY;
export const PAGE_SURFACE_BOUNDS = DEFAULT_DESKTOP_LAYOUT.pageSurfaceBounds;
export const STATUS_BAR_HEIGHT = DEFAULT_DESKTOP_LAYOUT.statusBarHeight;
export const NAVIGATION_BAR_HEIGHT = DEFAULT_DESKTOP_LAYOUT.navigationBarHeight;
export const NAVIGATION_BAR_VISIBLE = DEFAULT_DESKTOP_LAYOUT.navigationBarVisible;

/**
 * Source: phone `FolderPage.J0()` builds the current page scissor from the
 * folder page margins. A theme-owned inset is only the explicit Glime
 * small-screen adaptation and is resolved against its scaled texture here.
 */
export function folderOpenContentBounds(
	surface: Readonly<FolderOpenSurfaceGeometry>,
	folder: Readonly<ResolvedFolderGeometry> = DEFAULT_DESKTOP_LAYOUT.folder,
): Readonly<FolderOpenBounds> {
	const insets = surface.openContentClipInsets;
	if (!insets) return folder.pageClip;

	const texture = folderOpenTextureBounds(surface, folder);
	return {
		x: texture.x + texture.width * insets.left,
		y: texture.y + texture.height * insets.top,
		width: texture.width * (1 - insets.left - insets.right),
		height: texture.height * (1 - insets.top - insets.bottom),
	};
}

/**
 * Resolves the stable open-folder input guard independently from the child
 * scissor. Source: `FolderPageView.getAllViewCanBeTouched()` exposes the current
 * `FolderPage`, while `FolderPage.J0()` applies `C` only to render scissoring;
 * the two concepts are not the same node property. The optional top inset is a
 * measured asset/input adaptation and may only extend the guard upward. Left,
 * right and bottom stay identical to the content scissor.
 */
export function folderOpenInputBounds(
	surface: Readonly<FolderOpenSurfaceGeometry>,
	folder: Readonly<ResolvedFolderGeometry> = DEFAULT_DESKTOP_LAYOUT.folder,
): Readonly<FolderOpenBounds> {
	const content = folderOpenContentBounds(surface, folder);
	const topInset = surface.openInputTopInset;
	if (topInset === undefined) return content;

	const texture = folderOpenTextureBounds(surface, folder);
	const top = texture.y + texture.height * topInset;
	if (top > content.y) {
		throw new RangeError("openInputTopInset must not contract the folder content boundary");
	}
	const bottom = content.y + content.height;
	return {
		x: content.x,
		y: top,
		width: content.width,
		height: bottom - top,
	};
}

function folderOpenTextureBounds(
	surface: Readonly<FolderOpenSurfaceGeometry>,
	folder: Readonly<ResolvedFolderGeometry>,
): Readonly<FolderOpenBounds> {
	const textureScale = surface.openTextureScale ?? 1;
	const width = folder.bookcaseWidth * textureScale;
	const height = folder.bookcaseHeight * textureScale;
	return {
		x: (folder.viewport.width - width) / 2,
		y: folder.bookcaseTop + (folder.bookcaseHeight - height) / 2,
		width,
		height,
	};
}

export function folderPreviewSize(layout: Readonly<DesktopLayout>) {
	return layout.mode.iconSizeWithShadow;
}

/**
 * Source: `FolderIcons.c()` and `FolderPageView.k(boolean)` select the 2x2
 * preview and bookcase when the folder's total member count is at most four;
 * all larger folders use the 3x3 family, independent of the visible page.
 */
export function folderPreviewGridSize(itemCount: number): FolderPreviewGridSize {
	return itemCount <= 4 ? 2 : 3;
}

export function folderPreviewGeometry(
	layout: Readonly<DesktopLayout>,
	itemCount: number,
): Readonly<FolderPreviewGeometry> {
	return layout.mode.folderPreview[folderPreviewGridSize(itemCount)];
}

export function folderPreviewCenterOffsetY(layout: Readonly<DesktopLayout>, itemCount: number) {
	const gridSize = folderPreviewGridSize(itemCount);
	const preview = layout.mode.folderPreview[gridSize];
	return (
		(folderPreviewSize(layout) -
			(preview.iconSideLength * gridSize + preview.verticalGap * (gridSize - 1))) /
			2 -
		preview.topMargin
	);
}

export interface ViewportTransform {
	scale: number;
	x: number;
	y: number;
}

export function fitDesignViewport(
	width: number,
	height: number,
	viewport: Readonly<LauncherViewportSize> = DEFAULT_DESKTOP_LAYOUT.viewport,
): ViewportTransform {
	const scale = Math.min(width / viewport.width, height / viewport.height);

	return {
		scale,
		x: (width - viewport.width * scale) / 2,
		y: (height - viewport.height * scale) / 2,
	};
}

export function cellCenter(layout: Readonly<DesktopLayout>, index: number) {
	const column = index % layout.mode.columns;
	const row = Math.floor(index / layout.mode.columns);

	return {
		x: column * layout.cellWidth + layout.cellWidth / 2,
		y: layout.gridTop + row * layout.cellHeight + layout.cellHeight / 2,
	};
}

export function folderCellCenter(
	index: number,
	folder: Readonly<ResolvedFolderGeometry> = DEFAULT_DESKTOP_LAYOUT.folder,
) {
	const cellWidth = folder.pageClip.width / folder.gridColumns;
	const cellHeight = folder.pageClip.height / folder.gridRows;
	return {
		x: folder.pageClip.x + ((index % folder.gridColumns) + 0.5) * cellWidth,
		y: folder.pageClip.y + (Math.floor(index / folder.gridColumns) + 0.5) * cellHeight,
	};
}

export function pageDotCenterX(
	pageCount: number,
	index: number,
	viewportWidth = DEFAULT_DESKTOP_LAYOUT.viewport.width,
	dotSize = DEFAULT_DESKTOP_LAYOUT.pageDots.size,
	dotSpacing = DEFAULT_DESKTOP_LAYOUT.pageDots.spacing,
) {
	const totalWidth = pageCount * dotSize + (pageCount - 1) * dotSpacing;
	return viewportWidth / 2 - totalWidth / 2 + dotSize / 2 + index * (dotSize + dotSpacing);
}

export function folderPreviewIconCenter(
	layout: Readonly<DesktopLayout>,
	itemCount: number,
	index: number,
) {
	const gridSize = folderPreviewGridSize(itemCount);
	const preview = layout.mode.folderPreview[gridSize];
	const size = folderPreviewSize(layout);
	return {
		x:
			-size / 2 +
			preview.leftMargin +
			preview.iconSideLength / 2 +
			(index % gridSize) * (preview.iconSideLength + preview.horizontalGap),
		y:
			-size / 2 +
			preview.topMargin +
			preview.iconSideLength / 2 +
			Math.floor(index / gridSize) * (preview.iconSideLength + preview.verticalGap),
	};
}

export function pageCellCenterInViewport(
	layout: Readonly<DesktopLayout>,
	pageIndex: number,
	slotIndex: number,
	pageOffset: number,
) {
	const center = cellCenter(layout, slotIndex);
	return {
		x: center.x + pageIndex * layout.viewport.width + pageOffset,
		y: center.y,
	};
}

export type DockTrashPlacement = "left" | "center" | "right";

export interface DockGeometry {
	left: number;
	right: number;
	spacing: number;
	trashX: number | undefined;
}

function occupiedDockWidth(itemCount: number, viewportWidth: number) {
	if (itemCount === 4) return viewportWidth * 0.75;
	return itemCount <= 0 ? 0 : (viewportWidth / (itemCount + 1)) * itemCount;
}

/**
 * Computes the one-dimensional Dock layout shared by rendering and hit tests.
 * At rest the current items divide the full Dock width. During a desktop drag,
 * the original launcher shrinks the occupied area and reserves the opposite
 * side for the trash. A lone dragged Dock item uses the centered-trash special
 * case.
 */
export function dockGeometry(
	itemCount: number,
	trashPlacement?: DockTrashPlacement,
	viewportWidth = DEFAULT_DESKTOP_LAYOUT.viewport.width,
): DockGeometry {
	if (itemCount <= 0) {
		return {
			left: 0,
			right: 0,
			spacing: 0,
			trashX: trashPlacement === undefined ? undefined : viewportWidth / 2,
		};
	}
	if (trashPlacement === undefined || trashPlacement === "center") {
		return {
			left: 0,
			right: viewportWidth,
			spacing: viewportWidth / itemCount,
			trashX: trashPlacement === "center" ? viewportWidth / 2 : undefined,
		};
	}

	const occupiedWidth = occupiedDockWidth(itemCount, viewportWidth);
	const reservedWidth = viewportWidth - occupiedWidth;
	const left = trashPlacement === "left" ? reservedWidth : 0;
	return {
		left,
		right: left + occupiedWidth,
		spacing: occupiedWidth / itemCount,
		trashX: trashPlacement === "left" ? reservedWidth / 2 : viewportWidth - reservedWidth / 2,
	};
}

export function dockCellCenter(
	layout: Readonly<DesktopLayout>,
	index: number,
	itemCount: number,
	trashPlacement?: DockTrashPlacement,
) {
	const geometry = dockGeometry(itemCount, trashPlacement, layout.viewport.width);
	return {
		x: geometry.left + geometry.spacing * (index + 0.5),
		y: layout.dockTop + layout.dockHeight / 2,
	};
}

export function trashCenterX(
	itemCount: number,
	placement: DockTrashPlacement,
	viewportWidth = DEFAULT_DESKTOP_LAYOUT.viewport.width,
) {
	return dockGeometry(itemCount, placement, viewportWidth).trashX ?? viewportWidth / 2;
}
