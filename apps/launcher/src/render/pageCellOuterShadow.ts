import { Container, Sprite, type Texture } from "pixi.js";
import type { PageMotionSlotFrame } from "../animation/pageMotion";
import { applySpatialNode, type PerspectiveCamera } from "./spatial";

export interface PageCellOuterShadowAsset {
	texture: Texture;
	size: Readonly<{ width: number; height: number }>;
}

interface PageCellOuterShadowView {
	root: Container;
}

/** Owns the theme `brick_up_shadow` Sprites declared by per-slot motion frames. */
export class PageCellOuterShadowRenderer {
	private readonly texture: Texture;
	private readonly layer: Container;
	private readonly size: Readonly<{ width: number; height: number }>;
	private readonly views: PageCellOuterShadowView[] = [];

	constructor(asset: Readonly<PageCellOuterShadowAsset>, layer: Container) {
		if (
			!Number.isFinite(asset.size.width) ||
			!Number.isFinite(asset.size.height) ||
			asset.size.width <= 0 ||
			asset.size.height <= 0
		) {
			throw new RangeError("Page Cell outer-shadow size must be positive");
		}
		this.texture = asset.texture;
		this.layer = layer;
		this.size = asset.size;
	}

	preflight(count: number) {
		if (!Number.isInteger(count) || count < 0) {
			throw new RangeError("Page Cell outer-shadow capacity must be a non-negative integer");
		}
		const initialLength = this.views.length;
		try {
			while (this.views.length < count) {
				const root = new Container();
				const sprite = new Sprite(this.texture);
				sprite.anchor.set(0.5);
				sprite.width = this.size.width;
				sprite.height = this.size.height;
				root.visible = false;
				root.addChild(sprite);
				this.layer.addChild(root);
				this.views.push({ root });
			}
		} catch (error) {
			for (const { root } of this.views.splice(initialLength)) {
				root.destroy({ children: true });
			}
			throw error;
		}
	}

	present(frames: readonly PageMotionSlotFrame[], camera?: Readonly<PerspectiveCamera>) {
		const active = frames.filter(
			(frame) =>
				frame.visible &&
				frame.alpha > 0 &&
				frame.outerShadow !== undefined &&
				frame.outerShadow.alpha > 0,
		);
		this.preflight(active.length);
		active.forEach((frame, index) => {
			const { root } = this.views[index]!;
			applySpatialNode(root, frame.pose, camera);
			root.alpha = frame.alpha * frame.outerShadow!.alpha;
			// Source: Cell.showOuterShadow() attaches PressUpShadow behind the same
			// Cell layer. Half a painter step keeps it behind its own cropped plane
			// without changing the recovered per-slot order.
			root.zIndex = frame.renderOrder - 0.5;
			root.visible = true;
		});
		for (let index = active.length; index < this.views.length; index++) {
			this.views[index]!.root.visible = false;
		}
	}

	hide() {
		for (const { root } of this.views) root.visible = false;
	}

	destroy() {
		for (const { root } of this.views) root.destroy({ children: true });
		this.views.length = 0;
	}
}
