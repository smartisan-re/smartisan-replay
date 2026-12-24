import Konva from "konva";
import { LassoOutline } from "./LassoOutline";
import {
	DOCUMENT_PIXEL_RATIO,
	IDENTITY_TRANSFORM,
	TILE_SIZE,
	inverseTransformPoint,
	isIdentityTransform,
	pointInPolygon,
	snapDocumentCoordinate,
	transformPoint,
	transformScale,
	translateTransform,
	type AffineTransform,
	type BoardPoint,
	type Bounds,
} from "./model";
import type { SelectionFragment, TileTransaction } from "./TileDocument";

export class FloatingSelection {
	readonly fragments: readonly SelectionFragment[];
	readonly transaction: TileTransaction;
	readonly #points: readonly Pick<BoardPoint, "x" | "y">[];
	readonly #group = new Konva.Group({ listening: false });
	readonly #outline: LassoOutline;
	readonly #bounds: Bounds;
	readonly #fragmentNodes: { fragment: SelectionFragment; node: Konva.Image }[] = [];
	#displayScale = 1;
	#displayPixelRatio = 1;
	#displayOffsetX = 0;
	#displayOffsetY = 0;
	#transform: AffineTransform = { ...IDENTITY_TRANSFORM };

	constructor(
		layer: Konva.Layer,
		points: readonly Pick<BoardPoint, "x" | "y">[],
		bounds: Bounds,
		fragments: readonly SelectionFragment[],
		transaction: TileTransaction,
		cssPixelsPerDp: number,
	) {
		this.#points = points;
		this.#bounds = bounds;
		this.fragments = fragments;
		this.transaction = transaction;

		for (const fragment of fragments) {
			const node = new Konva.Image({
				image: fragment.canvas,
				listening: false,
				perfectDrawEnabled: false,
			});
			this.#fragmentNodes.push({ fragment, node });
			this.#group.add(node);
		}

		this.#outline = new LassoOutline(this.#group, layer, points, true, true, cssPixelsPerDp);
		layer.add(this.#group);
		layer.batchDraw();
	}

	contains(point: Pick<BoardPoint, "x" | "y">) {
		const localPoint = inverseTransformPoint(this.#transform, point);
		if (!localPoint) return false;
		if (
			localPoint.x < this.#bounds.left ||
			localPoint.x > this.#bounds.right ||
			localPoint.y < this.#bounds.top ||
			localPoint.y > this.#bounds.bottom
		) {
			return false;
		}
		return pointInPolygon(localPoint, this.#points);
	}

	setTransform(transform: AffineTransform) {
		this.#transform = { ...transform };
		this.#positionFragments();
		this.#group.getLayer()?.batchDraw();
	}

	translateFrom(transform: AffineTransform, deltaX: number, deltaY: number) {
		this.setTransform(translateTransform(transform, deltaX, deltaY, DOCUMENT_PIXEL_RATIO));
	}

	setDisplayTransform(scale: number, pixelRatio: number, offsetX: number, offsetY: number) {
		this.#displayScale = scale;
		this.#displayPixelRatio = pixelRatio;
		this.#displayOffsetX = offsetX;
		this.#displayOffsetY = offsetY;
		this.#positionFragments();
		this.#group.getLayer()?.batchDraw();
	}

	get transform() {
		return { ...this.#transform };
	}

	get center() {
		return transformPoint(this.#transform, {
			x: (this.#bounds.left + this.#bounds.right) / 2,
			y: (this.#bounds.top + this.#bounds.bottom) / 2,
		});
	}

	get changed() {
		return !isIdentityTransform(this.#transform);
	}

	setMoving(moving: boolean) {
		this.#outline.setMoving(moving);
	}

	setCssPixelsPerDp(cssPixelsPerDp: number) {
		this.#outline.setCssPixelsPerDp(cssPixelsPerDp);
	}

	destroy() {
		const layer = this.#group.getLayer();
		this.#outline.destroy();
		this.#group.destroy();
		layer?.batchDraw();
	}

	#positionFragments() {
		const scale = transformScale(this.#transform);
		this.#group.position({ x: this.#transform.e, y: this.#transform.f });
		this.#group.scale({ x: scale, y: scale });
		this.#group.rotation((Math.atan2(this.#transform.b, this.#transform.a) * 180) / Math.PI);

		const axisAligned =
			this.#transform.a > 0 &&
			this.#transform.d > 0 &&
			Math.abs(this.#transform.b) < 0.000_001 &&
			Math.abs(this.#transform.c) < 0.000_001;
		for (const { fragment, node } of this.#fragmentNodes) {
			if (!axisAligned) {
				node.position({ x: fragment.left, y: fragment.top });
				node.size({ width: TILE_SIZE, height: TILE_SIZE });
				continue;
			}

			const absoluteLeft = this.#transform.a * fragment.left + this.#transform.e;
			const absoluteTop = this.#transform.d * fragment.top + this.#transform.f;
			const left = snapDocumentCoordinate(
				absoluteLeft,
				this.#displayScale,
				this.#displayOffsetX,
				this.#displayPixelRatio,
			);
			const top = snapDocumentCoordinate(
				absoluteTop,
				this.#displayScale,
				this.#displayOffsetY,
				this.#displayPixelRatio,
			);
			const right = snapDocumentCoordinate(
				absoluteLeft + TILE_SIZE * this.#transform.a,
				this.#displayScale,
				this.#displayOffsetX,
				this.#displayPixelRatio,
			);
			const bottom = snapDocumentCoordinate(
				absoluteTop + TILE_SIZE * this.#transform.d,
				this.#displayScale,
				this.#displayOffsetY,
				this.#displayPixelRatio,
			);
			node.position({
				x: (left - this.#transform.e) / this.#transform.a,
				y: (top - this.#transform.f) / this.#transform.d,
			});
			node.size({
				width: (right - left) / this.#transform.a,
				height: (bottom - top) / this.#transform.d,
			});
		}
	}
}
