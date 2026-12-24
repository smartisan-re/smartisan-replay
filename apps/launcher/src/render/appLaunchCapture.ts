import type { AppLaunchSourceRect, AppLaunchViewport } from "../animation/appLaunchMotion";

export type AppLaunchPhysicalSide = "left" | "top" | "right" | "bottom";

/**
 * Source: 3.7.5 `DrawCellToPrePareRenderTarget.drawSide()` and its four
 * Gaussian helpers. Every sampled edge is 18 design pixels thick.
 */
export const ORIGINAL_APP_LAUNCH_SIDE_THICKNESS = 18;

/**
 * Source: the same renderer writes left/right into 18×72 viewports and
 * top/bottom into 72×18 viewports before WindowManager consumes sideCount.
 */
export const ORIGINAL_APP_LAUNCH_SIDE_LENGTH = 72;

export type AppLaunchSideSampleRects = Readonly<
	Record<AppLaunchPhysicalSide, Readonly<AppLaunchSourceRect>>
>;

export interface AppLaunchTextureFrame {
	readonly x: number;
	readonly y: number;
	readonly width: number;
	readonly height: number;
}

/** Maps a design-space sample into a possibly cropped or downsampled Pixi Texture frame. */
export function appLaunchTextureSampleFrame(
	textureFrame: Readonly<AppLaunchTextureFrame>,
	viewport: Readonly<AppLaunchViewport>,
	sample: Readonly<AppLaunchSourceRect>,
): AppLaunchTextureFrame {
	if (viewport.width <= 0 || viewport.height <= 0) {
		throw new RangeError("App-launch sample viewport must be positive");
	}
	return {
		x: textureFrame.x + (sample.x / viewport.width) * textureFrame.width,
		y: textureFrame.y + (sample.y / viewport.height) * textureFrame.height,
		width: (sample.width / viewport.width) * textureFrame.width,
		height: (sample.height / viewport.height) * textureFrame.height,
	};
}

/** Screen-space source strips used by the original Gaussian sideCount=4 shot. */
export function originalAppLaunchSideSampleRects(
	source: Readonly<AppLaunchSourceRect>,
): AppLaunchSideSampleRects {
	const thickness = ORIGINAL_APP_LAUNCH_SIDE_THICKNESS;
	if (source.width < thickness || source.height < thickness) {
		throw new RangeError("App-launch source must be at least one side strip thick");
	}
	return {
		left: { x: source.x, y: source.y, width: thickness, height: source.height },
		top: { x: source.x, y: source.y, width: source.width, height: thickness },
		right: {
			x: source.x + source.width - thickness,
			y: source.y,
			width: thickness,
			height: source.height,
		},
		bottom: {
			x: source.x,
			y: source.y + source.height - thickness,
			width: source.width,
			height: thickness,
		},
	};
}

/**
 * Source: 3.7.5 `SmartisanFlipAnimation.computeShadowMVP()`. The original
 * background patch sits behind the complete prism while projecting back onto
 * the clicked Cell rectangle.
 */
export function originalAppLaunchShadowWorldZ(
	source: Readonly<AppLaunchSourceRect>,
	viewport: Readonly<AppLaunchViewport>,
) {
	if (source.width <= 0 || viewport.width <= 0 || viewport.height <= 0) {
		throw new RangeError("App-launch shadow geometry must be positive");
	}
	const scaleWidth = viewport.width / source.width;
	return -((viewport.height * scaleWidth - viewport.height) * 2);
}
