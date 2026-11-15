import { fitDesignViewport, type LauncherViewportSize } from "./design";

export const LAUNCHER_RENDER_RESOLUTION_IDS = ["1080x2340"] as const;
export type LauncherRenderResolutionId = (typeof LAUNCHER_RENDER_RESOLUTION_IDS)[number];

export interface LauncherRenderResolutionProfile {
	readonly id: LauncherRenderResolutionId;
	readonly displayName: string;
	readonly outputRaster: Readonly<LauncherViewportSize>;
}

/**
 * Web output profiles, deliberately separate from `LauncherDeviceProfile`.
 *
 * Source distinction:
 * - Original `ResourceValue.p.b()` names density modes 1/2/3 as
 *   `Textures/720p`, `Textures/1080p`, and `Textures/1440p`.
 * - The active ROM profile is the independently recovered 1080×2340,
 *   density-mode-2 layout. Audited built-in/downloaded themes, including
 *   Grid, provide a single `Textures/1080p/background.png` rather than
 *   aspect-ratio-specific wallpaper families.
 *
 * Keeping the logical viewport unchanged means every original coordinate,
 * hit target, camera value and visual parameter is evaluated exactly once.
 * Keeping this as a one-entry catalog preserves one typed control/renderer
 * boundary without pretending that unsupported 720/1440 outputs are original
 * device or theme variants.
 */
export const LAUNCHER_RENDER_RESOLUTION_PROFILES = [
	{
		id: "1080x2340",
		displayName: "1080 × 2340",
		outputRaster: { width: 1080, height: 2340 },
	},
] as const satisfies readonly LauncherRenderResolutionProfile[];

export const DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID: LauncherRenderResolutionId = "1080x2340";

const profileById = new Map(
	LAUNCHER_RENDER_RESOLUTION_PROFILES.map((profile) => [profile.id, profile]),
);

export function resolveLauncherRenderResolution(
	id: LauncherRenderResolutionId = DEFAULT_LAUNCHER_RENDER_RESOLUTION_ID,
): Readonly<LauncherRenderResolutionProfile> {
	const profile = profileById.get(id);
	if (!profile) throw new RangeError(`Unknown Launcher render resolution ${id}`);
	return profile;
}

export function launcherOutputRasterSize(profile: Readonly<LauncherRenderResolutionProfile>) {
	return profile.outputRaster;
}

/**
 * One Pixi resolution value can only express uniform sampling. Reject an
 * output/profile pair whose aspect ratios differ instead of distorting the
 * recovered Android geometry.
 */
export function launcherDesignRasterScale(
	viewport: Readonly<LauncherViewportSize>,
	profile: Readonly<LauncherRenderResolutionProfile>,
) {
	const scaleX = profile.outputRaster.width / viewport.width;
	const scaleY = profile.outputRaster.height / viewport.height;
	if (
		!Number.isFinite(scaleX) ||
		!Number.isFinite(scaleY) ||
		scaleX <= 0 ||
		scaleY <= 0 ||
		Math.abs(scaleX - scaleY) > Number.EPSILON * Math.max(scaleX, scaleY) * 8
	) {
		throw new RangeError("Launcher output raster must match the device viewport aspect ratio");
	}
	return scaleX;
}

export interface LauncherRendererViewport {
	readonly hostWidth: number;
	readonly hostHeight: number;
	readonly rendererResolution: number;
	readonly transform: ReturnType<typeof fitDesignViewport>;
	readonly outputRaster: Readonly<{ width: number; height: number }>;
}

/**
 * Resolves Pixi's backing-store density so the fitted design rectangle—not
 * browser CSS pixels or `devicePixelRatio`—contains the selected raster size.
 * Letterbox pixels remain outside that rectangle and never alter Android-space
 * geometry. This formula is a Web/Pixi adapter, not an original visual value.
 */
export function launcherRendererViewport(
	hostWidth: number,
	hostHeight: number,
	viewport: Readonly<LauncherViewportSize>,
	profile: Readonly<LauncherRenderResolutionProfile>,
): LauncherRendererViewport {
	if (!Number.isFinite(hostWidth) || !Number.isFinite(hostHeight)) {
		throw new RangeError("Launcher host size must be finite");
	}
	const safeWidth = hostWidth > 0 ? hostWidth : viewport.width;
	const safeHeight = hostHeight > 0 ? hostHeight : viewport.height;
	const transform = fitDesignViewport(safeWidth, safeHeight, viewport);
	const outputRaster = launcherOutputRasterSize(profile);
	launcherDesignRasterScale(viewport, profile);
	const fittedDesignWidth = viewport.width * transform.scale;
	return {
		hostWidth: safeWidth,
		hostHeight: safeHeight,
		rendererResolution: outputRaster.width / fittedDesignWidth,
		transform,
		outputRaster,
	};
}
