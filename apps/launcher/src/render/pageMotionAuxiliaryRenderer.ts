import { Container, Graphics, Sprite, Texture } from "pixi.js";
import type { PageMotionAuxiliaryFrame } from "../animation/pageMotion";
import type { ProjectiveSurfaceBounds } from "./projectiveSurface";

export interface PageMotionAuxiliaryTarget {
	background: Sprite;
	resolveBackgroundBaseTint?: () => number;
	backgroundLayer: Container;
	surfaceLayer: Container;
	surface: Readonly<ProjectiveSurfaceBounds>;
	textureUrls: Readonly<{ topEdge: string; bottomEdge: string }>;
}

const TOP_EDGE_SHADOW_HEIGHT = 155;
const BOTTOM_EDGE_SHADOW_HEIGHT = 32;

/**
 * Source: original `TextureModularColorMaterial` multiplies the sampled
 * texture by `uModularColor`; rotate-page passes its K-derived channel
 * directly, without an additional linear-to-sRGB transfer.
 */
export function colorMultiplierTint(multiplier: number) {
	const channel = Math.round(Math.min(1, Math.max(0, multiplier)) * 255);
	return (channel << 16) | (channel << 8) | channel;
}

export function multiplyTints(first: number, second: number) {
	const channel = (value: number, shift: number) => (value >> shift) & 0xff;
	const multiply = (shift: number) =>
		Math.round((channel(first, shift) * channel(second, shift)) / 0xff) << shift;
	return multiply(16) | multiply(8) | multiply(0);
}

export function pageEdgeShadowBounds(surface: Readonly<ProjectiveSurfaceBounds>) {
	return {
		top: {
			x: surface.x,
			// Source: `PageScrollAnimationGatherIcon.adustBackground()` places the
			// 155px top texture around `pageHeight / 2 - 77`, so after the original
			// camera compensation it starts at the page top and extends inward.
			y: surface.y,
			width: surface.width,
			height: TOP_EDGE_SHADOW_HEIGHT,
		},
		bottom: {
			x: surface.x,
			y: surface.y + surface.height - BOTTOM_EDGE_SHADOW_HEIGHT,
			width: surface.width,
			height: BOTTOM_EDGE_SHADOW_HEIGHT,
		},
	} as const;
}

/** Owns all non-page resources declared by a total PageMotionFrame. */
export class PageMotionAuxiliaryRenderer {
	private readonly target: Readonly<PageMotionAuxiliaryTarget>;
	private readonly overlay = new Graphics();
	private readonly topEdge: Sprite;
	private readonly bottomEdge: Sprite;

	constructor(target: Readonly<PageMotionAuxiliaryTarget>) {
		this.target = target;
		this.topEdge = new Sprite(Texture.from(target.textureUrls.topEdge));
		this.bottomEdge = new Sprite(Texture.from(target.textureUrls.bottomEdge));
		this.topEdge.visible = false;
		this.bottomEdge.visible = false;
		this.overlay.visible = false;
		target.backgroundLayer.addChild(this.topEdge, this.bottomEdge);
		target.surfaceLayer.addChild(this.overlay);
	}

	apply(frames: readonly PageMotionAuxiliaryFrame[]) {
		const backgroundBaseTint = this.target.resolveBackgroundBaseTint?.() ?? 0xffffff;
		this.target.background.tint = backgroundBaseTint;
		this.topEdge.visible = false;
		this.bottomEdge.visible = false;
		this.overlay.visible = false;

		for (const frame of frames) {
			switch (frame.kind) {
				case "background-tone":
					this.target.background.tint = multiplyTints(
						backgroundBaseTint,
						colorMultiplierTint(frame.multiplier),
					);
					break;
				case "page-edge-shadows":
					this.presentEdgeShadows(frame.alpha);
					break;
				case "color-overlay":
					this.overlay
						.clear()
						.rect(
							this.target.surface.x,
							this.target.surface.y,
							this.target.surface.width,
							this.target.surface.height,
						)
						.fill({ color: frame.color, alpha: frame.alpha });
					this.overlay.zIndex = frame.renderOrder;
					this.overlay.visible = frame.alpha > 0;
					break;
			}
		}
		this.target.backgroundLayer.visible = this.topEdge.visible || this.bottomEdge.visible;
	}

	destroy() {
		this.topEdge.destroy();
		this.bottomEdge.destroy();
		this.overlay.destroy();
		this.target.background.tint = this.target.resolveBackgroundBaseTint?.() ?? 0xffffff;
	}

	private presentEdgeShadows(alpha: number) {
		const bounds = pageEdgeShadowBounds(this.target.surface);
		this.topEdge.position.set(bounds.top.x, bounds.top.y);
		this.topEdge.width = bounds.top.width;
		this.topEdge.height = bounds.top.height;
		this.topEdge.alpha = alpha;
		this.topEdge.visible = alpha > 0;
		this.bottomEdge.position.set(bounds.bottom.x, bounds.bottom.y);
		this.bottomEdge.width = bounds.bottom.width;
		this.bottomEdge.height = bounds.bottom.height;
		this.bottomEdge.alpha = alpha;
		this.bottomEdge.visible = alpha > 0;
	}
}
