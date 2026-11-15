import { describe, expect, it } from "vitest";
import {
	DEFAULT_LAUNCHER_DEVICE_PROFILE,
	DESKTOP_VERTICAL_LAYOUT,
	DESIGN_WIDTH,
	STATUS_BAR_HEIGHT,
	createDesktopLayout,
} from "../layout/design";
import { textureThemeSurface } from "../theme/contract";
import { blackLauncherTheme } from "../theme/smartisan_theme_black";
import { createSystemBarsView } from "./systemBars";

const systemBarAssets = blackLauncherTheme.assets.systemBars;

describe("system bars", () => {
	it("maps the original status background over the runtime system-bar bounds", () => {
		const view = createSystemBarsView(systemBarAssets);
		if (!view.statusBarSurface || !view.statusBarBackground) {
			throw new Error("Black material theme must provide a status surface");
		}

		expect(view.root.children).toEqual([view.statusBarRoot, view.navigationBarRoot]);
		expect(view.statusBarRoot.children).toEqual([view.statusBarSurface.root]);
		expect(view.statusBarSurface.root.children).toEqual([view.statusBarBackground]);
		expect(view.navigationBarRoot?.children).toEqual([view.navigationBarSurface?.root]);
		expect(view.navigationBarSurface?.root.children).toEqual([view.navigationBarBackground]);
		expect(view.statusBarBackground.width).toBe(DESIGN_WIDTH);
		expect(view.statusBarBackground.height).toBe(STATUS_BAR_HEIGHT);
		expect(view.statusBarSurface.root.y).toBe(STATUS_BAR_HEIGHT / 2);
		expect(view.navigationBarBackground?.width).toBe(DESIGN_WIDTH);
		expect(view.navigationBarBackground?.height).toBe(90);
		expect(view.navigationBarSurface?.root.y).toBe(DESKTOP_VERTICAL_LAYOUT.contentBottom + 45);

		view.root.destroy({ children: true });
	});

	it("omits the navigation surface when the gesture profile reserves no inset", () => {
		const layout = createDesktopLayout(12, {
			...DEFAULT_LAUNCHER_DEVICE_PROFILE,
			systemBars: {
				statusBarHeight: 120,
				navigationBarHeight: 90,
				navigationBarVisible: false,
			},
		});
		const view = createSystemBarsView(systemBarAssets, layout);
		if (!view.statusBarSurface) {
			throw new Error("Black material theme must provide a status surface");
		}

		expect(view.root.children).toEqual([view.statusBarRoot]);
		expect(view.statusBarRoot.children).toEqual([view.statusBarSurface.root]);
		expect(view.navigationBarRoot).toBeUndefined();
		expect(view.navigationBarBackground).toBeUndefined();

		view.root.destroy({ children: true });
	});

	it("can leave the status space to SystemUI while retaining the navigation surface", () => {
		const view = createSystemBarsView({
			navigation: textureThemeSurface("navigation.png"),
		});

		expect(view.statusBarSurface).toBeUndefined();
		expect(view.statusBarBackground).toBeUndefined();
		expect(view.root.children).toEqual([view.navigationBarRoot]);
		expect(view.navigationBarSurface?.root.y).toBe(DESKTOP_VERTICAL_LAYOUT.contentBottom + 45);

		view.root.destroy({ children: true });
	});
});
