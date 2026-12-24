import { Texture } from "pixi.js";
import type { LauncherIconFamily } from "../domain/icons";
import { skiaBlurAlpha } from "./skiaBoxBlur";
import {
	browserTextureCanvasFactory,
	createTextureCanvas,
	drawTextureToCanvas,
	type TextureCanvasFactory,
} from "./textureCanvas";

export const ORIGINAL_ICON_SHADOW_CANVAS_SIZE = 246;
export const ORIGINAL_ICON_SHADOW_CORE_SIZE = 192;

const ORIGINAL_ICON_SHADOW_CORE_X =
	(ORIGINAL_ICON_SHADOW_CANVAS_SIZE - ORIGINAL_ICON_SHADOW_CORE_SIZE) / 2;
const ORIGINAL_ICON_SHADOW_CORE_Y = ORIGINAL_ICON_SHADOW_CORE_X / 2;
const SKIA_LEGACY_RADIUS_TO_SIGMA = 0.57735;
const LAUNCHER_BLUR_MASK_RADIUS_MULTIPLIER = 1.5;

interface OriginalIconShadowFamilySpec {
	readonly radii: readonly [number, number];
	readonly alphaBytes: readonly [number, number];
	readonly extraOffsetY: number;
}

const ORIGINAL_ICON_SHADOW_FAMILIES = {
	dark: {
		radii: [9, 3],
		alphaBytes: [0x21, 0x29],
		extraOffsetY: 0,
	},
	light: {
		radii: [9, 3],
		alphaBytes: [0x12, 0x12],
		extraOffsetY: 0,
	},
	transparent: {
		radii: [16, 10],
		alphaBytes: [0x0b, 0x0f],
		extraOffsetY: 2,
	},
} as const satisfies Record<LauncherIconFamily, OriginalIconShadowFamilySpec>;

export interface OrdinaryIconShadowLayer {
	readonly radius: number;
	readonly alpha: number;
	readonly blurMaskRadius: number;
	readonly blurSigma: number;
	readonly blurBorder: number;
	readonly bitmapSize: number;
	readonly normalMaskOffsetY: number;
	readonly offsetY: number;
}

export interface OrdinaryIconShadowPlan {
	readonly canvasSize: number;
	readonly core: Readonly<{ x: number; y: number; size: number }>;
	readonly layers: readonly [OrdinaryIconShadowLayer, OrdinaryIconShadowLayer];
}

function skiaSigmaForLauncherRadius(radius: number) {
	const blurMaskRadius = radius * LAUNCHER_BLUR_MASK_RADIUS_MULTIPLIER;
	return {
		blurMaskRadius,
		blurSigma: SKIA_LEGACY_RADIUS_TO_SIGMA * blurMaskRadius + 0.5,
	};
}

/**
 * Reconstructs the finite A8 mask border returned through `extractAlpha()`.
 * Source: Skia `SkMaskBlurFilter.cpp`, `PlanGauss(double sigma)`: window is
 * `floor(sigma * 3 * sqrt(2*pi) / 4 + 0.5)`, then three odd/even box passes
 * produce the documented border formula.
 * https://skia.googlesource.com/skia/+/e60e56003bce/src/core/SkMaskBlurFilter.cpp
 */
function skiaPlanGaussBorder(sigma: number) {
	const possibleWindow = Math.floor((sigma * 3 * Math.sqrt(2 * Math.PI)) / 4 + 0.5);
	const window = Math.max(1, possibleWindow);
	return window % 2 === 1 ? (3 * (window - 1)) / 2 : (3 * window) / 2 - 1;
}

/**
 * Pure reconstruction of the ordinary icon-shadow preprocessing inputs.
 *
 * Sources:
 * - Launcher `data/g.java a(Bitmap,int,boolean)` always authors a 246px
 *   MODE_9 canvas around a 192px source icon, places the source at
 *   `(27, 13.5)`, uses `round(sqrt(radius))` as the downward shadow offset,
 *   and adds another 2px for the transparent family. Its helper first pads the
 *   source by `radius`, then `extractAlpha()` expands it by the Skia blur
 *   border; the resulting complete bitmap—not the source center—is placed at
 *   that downward offset.
 * - Launcher 1080x2340 resources provide dark `9/3, 0x21/0x29`, inherited
 *   light `9/3, 0x12/0x12`, and transparent `16/10, 0x0b/0x0f`.
 * - `data/g.java` passes `1.5 * radius` to Android `BlurMaskFilter`. Android's
 *   Skia conversion is `sigma = 0.57735 * legacyRadius + 0.5`:
 *   https://skia.googlesource.com/skia/+/83739ee0da1e/src/core/SkBlurMask.cpp#22
 */
export function ordinaryIconShadowPlan(family: LauncherIconFamily): OrdinaryIconShadowPlan {
	const spec = ORIGINAL_ICON_SHADOW_FAMILIES[family];
	const createLayer = (index: 0 | 1): OrdinaryIconShadowLayer => {
		const radius = spec.radii[index];
		const blur = skiaSigmaForLauncherRadius(radius);
		const blurBorder = skiaPlanGaussBorder(blur.blurSigma);
		return {
			radius,
			alpha: spec.alphaBytes[index] / 0xff,
			...blur,
			blurBorder,
			bitmapSize: ORIGINAL_ICON_SHADOW_CORE_SIZE + 2 * (radius + blurBorder),
			normalMaskOffsetY: -blurBorder,
			offsetY: Math.round(Math.sqrt(radius)) + spec.extraOffsetY,
		};
	};
	return {
		canvasSize: ORIGINAL_ICON_SHADOW_CANVAS_SIZE,
		core: {
			x: ORIGINAL_ICON_SHADOW_CORE_X,
			y: ORIGINAL_ICON_SHADOW_CORE_Y,
			size: ORIGINAL_ICON_SHADOW_CORE_SIZE,
		},
		layers: [createLayer(0), createLayer(1)],
	};
}

export interface OrdinaryIconShadowPass {
	render(source: Texture, family: LauncherIconFamily): Texture;
	destroy(): void;
}

export type IconShadowCanvasFactory = TextureCanvasFactory;

function blurShadowAlpha(
	context: CanvasRenderingContext2D,
	{ bitmapSize, blurSigma }: OrdinaryIconShadowLayer,
) {
	// The following source-in fill replaces RGB, so only the mask needs blurring.
	const pixels = context.getImageData(0, 0, bitmapSize, bitmapSize);
	const alpha = new Uint8ClampedArray(bitmapSize * bitmapSize);
	for (let index = 0; index < alpha.length; index++) {
		alpha[index] = pixels.data[index * 4 + 3]!;
	}
	const blurred = skiaBlurAlpha(alpha, bitmapSize, bitmapSize, blurSigma);
	for (let index = 0; index < blurred.length; index++) {
		pixels.data[index * 4 + 3] = blurred[index]!;
	}
	context.putImageData(pixels, 0, 0);
}

/**
 * Cached-icon preprocessing equivalent to Launcher's Android Canvas path.
 * Each radius draws the two visible NORMAL masks before the source icon. The
 * recovered helper clears `glowShape` before extracting its nominal OUTER mask,
 * so that third bitmap is empty in the original and must not be reconstructed
 * as another visible shadow. Canvas `blur()` consumes the recovered Skia sigma;
 * browser floating-point Gaussian sampling is formula-equivalent but not
 * claimed bit-identical to Android's A8/box-blur quantisation.
 */
export class CanvasOrdinaryIconShadowPass implements OrdinaryIconShadowPass {
	private readonly createCanvas: IconShadowCanvasFactory;
	private destroyed = false;

	constructor(createCanvasFactory: IconShadowCanvasFactory = browserTextureCanvasFactory) {
		this.createCanvas = createCanvasFactory;
	}

	render(source: Texture, family: LauncherIconFamily) {
		if (this.destroyed) throw new Error("Ordinary icon shadow pass is destroyed");
		if (source.width <= 0 || source.height <= 0) {
			throw new RangeError("Ordinary icon shadow source has invalid dimensions");
		}
		const plan = ordinaryIconShadowPlan(family);
		const output = createTextureCanvas(this.createCanvas, plan.canvasSize);

		for (const layer of plan.layers) {
			const normal = createTextureCanvas(this.createCanvas, layer.bitmapSize);
			const sourceInset = layer.radius + layer.blurBorder;
			const supportsFilter = "filter" in normal.context;
			if (supportsFilter) normal.context.filter = `blur(${layer.blurSigma}px)`;
			drawTextureToCanvas(
				normal.context,
				source,
				sourceInset,
				sourceInset,
				plan.core.size,
				plan.core.size,
			);
			if (supportsFilter) {
				normal.context.filter = "none";
			} else {
				blurShadowAlpha(normal.context, layer);
			}
			normal.context.globalCompositeOperation = "source-in";
			normal.context.fillStyle = `rgba(0, 0, 0, ${layer.alpha})`;
			normal.context.fillRect(0, 0, layer.bitmapSize, layer.bitmapSize);
			normal.context.globalCompositeOperation = "source-over";

			const layerBitmap = createTextureCanvas(this.createCanvas, layer.bitmapSize);
			// Source: `data/g.java applyCustomExpensiveOutlineWithBlur()`. Android's
			// NORMAL extract returns offset (-border,-border); the helper cancels the
			// X offset with `offsetx=border` but keeps Y=-border. This asymmetric
			// placement is what makes the effective shadow displacement
			// `radius + round(sqrt(radius))`, rather than another full border lower.
			layerBitmap.context.drawImage(normal.canvas, 0, layer.normalMaskOffsetY);
			layerBitmap.context.drawImage(normal.canvas, 0, layer.normalMaskOffsetY);

			const shadowX = (plan.canvasSize - layer.bitmapSize) / 2;
			const shadowY = plan.core.y + layer.offsetY;
			output.context.drawImage(layerBitmap.canvas, shadowX, shadowY);
		}

		drawTextureToCanvas(
			output.context,
			source,
			plan.core.x,
			plan.core.y,
			plan.core.size,
			plan.core.size,
		);
		return Texture.from(output.canvas);
	}

	destroy() {
		this.destroyed = true;
	}
}
