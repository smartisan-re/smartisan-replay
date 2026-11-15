import { Container, type Sprite } from "pixi.js";
import { DEFAULT_DESKTOP_LAYOUT, type DesktopLayout } from "../layout/design";
import type { LauncherThemeAssets } from "../theme/contract";
import {
	createThemeSurface,
	type ThemeSurfaceRenderer,
	type ThemeSurfaceView,
} from "./themeSurface";

export interface SystemBarsView {
	root: Container;
	statusBarRoot: Container;
	statusBarBackground: Sprite | undefined;
	statusBarSurface: ThemeSurfaceView | undefined;
	navigationBarRoot: Container | undefined;
	navigationBarBackground: Sprite | undefined;
	navigationBarSurface: ThemeSurfaceView | undefined;
}

/**
 * Source: `com.smartisanos.launcher.view.c0` (`StatusBar`). The original makes
 * a window-width mesh whose height is `Constants.status_bar_height` and maps
 * `assets/Textures/1080p/status_bar.png` onto it. The package bitmap is 60px
 * high in the main Launcher and 79px high in the external material packages;
 * `Constants` resolves the reference ROM's framework dimension to a 120px-high
 * target mesh (see `layout/design.ts` for the complete source chain).
 *
 * The status surface is optional: the reference R2/DARWIN transparent branch
 * leaves it to SystemUI while retaining the same layout inset.
 *
 * `com.smartisanos.launcher.view.x` (`NavigationBar`) similarly maps
 * `navigation_bar.png` onto the optional bottom inset. This is only the
 * Launcher-owned surface: Android SystemUI owns the navigation buttons or
 * gesture affordance as well as the ordinary status foreground, and this view
 * deliberately creates neither.
 */
export function createSystemBarsView(
	assets: Readonly<LauncherThemeAssets["systemBars"]>,
	layout: Readonly<DesktopLayout> = DEFAULT_DESKTOP_LAYOUT,
	surfaceRenderer?: ThemeSurfaceRenderer,
): SystemBarsView {
	const viewportWidth = layout.viewport.width;
	const root = new Container();
	const statusBarRoot = new Container();
	const statusBarSurface = assets.status
		? createThemeSurface(assets.status, viewportWidth, layout.statusBarHeight, surfaceRenderer)
		: undefined;
	const statusBarBackground = statusBarSurface?.foreground;
	if (statusBarSurface) {
		statusBarSurface.root.position.set(viewportWidth / 2, layout.statusBarHeight / 2);
		statusBarRoot.addChild(statusBarSurface.root);
		root.addChild(statusBarRoot);
	}

	let navigationBarRoot: Container | undefined;
	let navigationBarBackground: Sprite | undefined;
	let navigationBarSurface: ThemeSurfaceView | undefined;
	if (layout.navigationBarVisible) {
		navigationBarRoot = new Container();
		navigationBarSurface = createThemeSurface(
			assets.navigation,
			viewportWidth,
			layout.navigationBarHeight,
			surfaceRenderer,
		);
		navigationBarBackground = navigationBarSurface.foreground;
		navigationBarSurface.root.position.set(
			viewportWidth / 2,
			layout.contentBottom + layout.navigationBarHeight / 2,
		);
		navigationBarRoot.addChild(navigationBarSurface.root);
		root.addChild(navigationBarRoot);
	}

	return {
		root,
		statusBarRoot,
		statusBarBackground,
		statusBarSurface,
		navigationBarRoot,
		navigationBarBackground,
		navigationBarSurface,
	};
}
