import type { Texture } from "pixi.js";
import type { ThemeToneVariant } from "../theme/contract";

export interface PixelFrame {
	readonly height: number;
	readonly width: number;
	readonly x: number;
	readonly y: number;
}

export interface WallpaperToneProfile {
	readonly content: ThemeToneVariant;
	readonly navigation: ThemeToneVariant;
	readonly status: ThemeToneVariant;
}

export interface WallpaperToneFrames {
	readonly content: PixelFrame;
	readonly navigation: PixelFrame;
	readonly status: PixelFrame;
}

/** Source: normal-phone `b0/b.a(Bitmap,int[])` compares against 0.6 × 256. */
export const ORIGINAL_LIGHT_VARIANT_THRESHOLD = 0.6 * 256;

export function perceivedBrightness(pixels: Uint8ClampedArray) {
	if (pixels.length === 0 || pixels.length % 4 !== 0) {
		throw new RangeError("Brightness pixels must contain complete RGBA samples");
	}
	let sum = 0;
	for (let index = 0; index < pixels.length; index += 4) {
		// Source: `b0/b.java a(Bitmap,int[])` uses 0.21R + 0.72G + 0.07B.
		sum += pixels[index]! * 0.21 + pixels[index + 1]! * 0.72 + pixels[index + 2]! * 0.07;
	}
	return sum / (pixels.length / 4);
}

export function originalBrightnessSampleSize(size: number) {
	if (!Number.isFinite(size) || size <= 0) throw new RangeError("Sample size must be positive");
	// Source: `b0/b.a(Bitmap,int[])` floors each dimension divided by five only
	// when that dimension is greater than five.
	return size > 5 ? Math.floor(size / 5) : Math.floor(size);
}

export function toneVariantForBrightness(brightness: number): ThemeToneVariant {
	// Source: `Constants.initGaussianDarkLight()` only selects the normal or
	// `_light` resource suffix. Although `b0/b.a(Bitmap,int[])` also calculates
	// average RGB channels, they are not propagated into Launcher label paint;
	// this is luminance classification, not continuous wallpaper hue sampling.
	return brightness < ORIGINAL_LIGHT_VARIANT_THRESHOLD ? "dark" : "light";
}

export function sampleTextureBrightness(texture: Readonly<Texture>, frame: Readonly<PixelFrame>) {
	const resource = texture.source.resource as unknown as CanvasImageSource;
	const canvas = document.createElement("canvas");
	canvas.width = originalBrightnessSampleSize(frame.width);
	canvas.height = originalBrightnessSampleSize(frame.height);
	const context = canvas.getContext("2d", { willReadFrequently: true });
	if (!context) throw new Error("Wallpaper brightness sampling requires a 2D canvas context");
	try {
		context.imageSmoothingEnabled = false;
		context.drawImage(
			resource,
			frame.x,
			frame.y,
			frame.width,
			frame.height,
			0,
			0,
			canvas.width,
			canvas.height,
		);
		return perceivedBrightness(context.getImageData(0, 0, canvas.width, canvas.height).data);
	} catch (error) {
		// A guessed tone would select different original resources. Keep scene
		// construction transactional instead of silently inventing a fallback.
		throw new Error("Wallpaper pixels could not be sampled", { cause: error });
	}
}

export function transparentWallpaperToneFrames(width: number, height: number): WallpaperToneFrames {
	if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
		throw new RangeError("Wallpaper tone frame must be positive");
	}
	// Source: `b0/b.f(Bitmap)` copies the first 90px; `b0/b.e(Bitmap)` copies
	// the last 144px. `Constants.initGaussianDarkLight()` analyzes both copies
	// independently from the complete wallpaper analysis.
	const statusHeight = Math.min(height, 90);
	const navigationHeight = Math.min(height, 144);
	return {
		content: { x: 0, y: 0, width, height },
		status: { x: 0, y: 0, width, height: statusHeight },
		navigation: {
			x: 0,
			y: height - navigationHeight,
			width,
			height: navigationHeight,
		},
	};
}

export function analyzeTransparentWallpaperTone(texture: Readonly<Texture>): WallpaperToneProfile {
	const frames = transparentWallpaperToneFrames(texture.width, texture.height);
	return {
		content: toneVariantForBrightness(sampleTextureBrightness(texture, frames.content)),
		status: toneVariantForBrightness(sampleTextureBrightness(texture, frames.status)),
		navigation: toneVariantForBrightness(sampleTextureBrightness(texture, frames.navigation)),
	};
}
