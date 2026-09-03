import Konva from "konva";
import type { AffineTransform, BoardBackground, BoardPoint, Bounds } from "./model";
import {
	BOARD_SIZE,
	DOCUMENT_PIXEL_RATIO,
	TILE_SIZE,
	clamp,
	snapDocumentCoordinate,
	transformBounds,
} from "./model";
import { encodeTiledPng } from "./PngExporter";

interface Tile {
	column: number;
	row: number;
	canvas: HTMLCanvasElement;
	context: CanvasRenderingContext2D;
	node: Konva.Image;
}

export interface TileTransaction {
	before: Map<string, ImageData | null>;
	changed: Set<string>;
}

export interface TilePatch {
	key: string;
	before: ImageData | null;
	after: ImageData | null;
}

export interface SelectionFragment {
	canvas: HTMLCanvasElement;
	left: number;
	top: number;
}

const TILE_PIXEL_SIZE = TILE_SIZE * DOCUMENT_PIXEL_RATIO;
const TILE_COUNT = BOARD_SIZE / TILE_SIZE;

function tileKey(column: number, row: number) {
	return `${column}:${row}`;
}

function parseTileKey(key: string) {
	const [column, row] = key.split(":").map(Number);
	return { column: column ?? 0, row: row ?? 0 };
}

function tracePolygon(
	context: CanvasRenderingContext2D,
	points: readonly Pick<BoardPoint, "x" | "y">[],
) {
	const first = points[0];
	if (!first) return;
	context.beginPath();
	context.moveTo(first.x, first.y);
	for (const point of points.slice(1)) context.lineTo(point.x, point.y);
	context.closePath();
}

function pixelDataHasVisiblePixels(pixels: Uint8ClampedArray) {
	for (let offset = 3; offset < pixels.length; offset += 4) {
		if (pixels[offset] !== 0) return true;
	}
	return false;
}

function imageDataEquals(left: ImageData | null, right: ImageData | null) {
	if (left === right) return true;
	if (!left || !right || left.width !== right.width || left.height !== right.height) return false;
	for (let offset = 0; offset < left.data.length; offset += 1) {
		if (left.data[offset] !== right.data[offset]) return false;
	}
	return true;
}

function hasVisiblePixels(context: CanvasRenderingContext2D) {
	return pixelDataHasVisiblePixels(
		context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE).data,
	);
}

export class TileDocument {
	readonly #layer: Konva.Layer;
	readonly #tiles = new Map<string, Tile>();
	#displayScale = 1;
	#displayPixelRatio = 1;
	#displayOffsetX = 0;
	#displayOffsetY = 0;

	constructor(layer: Konva.Layer) {
		this.#layer = layer;
	}

	beginTransaction(): TileTransaction {
		return { before: new Map(), changed: new Set() };
	}

	setDisplayTransform(scale: number, devicePixelRatio: number, offsetX: number, offsetY: number) {
		this.#displayScale = scale;
		this.#displayPixelRatio = devicePixelRatio;
		this.#displayOffsetX = offsetX;
		this.#displayOffsetY = offsetY;
		for (const tile of this.#tiles.values()) this.#positionNode(tile);
		this.#layer.batchDraw();
	}

	mutate(
		bounds: Bounds,
		transaction: TileTransaction,
		draw: (context: CanvasRenderingContext2D) => void,
	) {
		const left = clamp(bounds.left, 0, BOARD_SIZE);
		const top = clamp(bounds.top, 0, BOARD_SIZE);
		const right = clamp(bounds.right, 0, BOARD_SIZE);
		const bottom = clamp(bounds.bottom, 0, BOARD_SIZE);
		if (right <= left || bottom <= top) return;

		const firstColumn = clamp(Math.floor(left / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastColumn = clamp(Math.floor((right - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);
		const firstRow = clamp(Math.floor(top / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastRow = clamp(Math.floor((bottom - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);

		for (let row = firstRow; row <= lastRow; row += 1) {
			for (let column = firstColumn; column <= lastColumn; column += 1) {
				const key = tileKey(column, row);
				const existing = this.#tiles.get(key);
				if (!transaction.before.has(key)) {
					transaction.before.set(
						key,
						existing ? existing.context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE) : null,
					);
				}

				const tile = existing ?? this.#createTile(column, row);
				tile.context.save();
				tile.context.translate(-column * TILE_SIZE, -row * TILE_SIZE);
				draw(tile.context);
				tile.context.restore();
				transaction.changed.add(key);
			}
		}

		this.#layer.batchDraw();
	}

	extractSelection(
		points: readonly Pick<BoardPoint, "x" | "y">[],
		bounds: Bounds,
	): SelectionFragment[] {
		if (points.length < 3) return [];
		const left = clamp(bounds.left, 0, BOARD_SIZE);
		const top = clamp(bounds.top, 0, BOARD_SIZE);
		const right = clamp(bounds.right, 0, BOARD_SIZE);
		const bottom = clamp(bounds.bottom, 0, BOARD_SIZE);
		if (right <= left || bottom <= top) return [];

		const firstColumn = clamp(Math.floor(left / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastColumn = clamp(Math.floor((right - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);
		const firstRow = clamp(Math.floor(top / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastRow = clamp(Math.floor((bottom - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);
		const fragments: SelectionFragment[] = [];

		for (let row = firstRow; row <= lastRow; row += 1) {
			for (let column = firstColumn; column <= lastColumn; column += 1) {
				const tile = this.#tiles.get(tileKey(column, row));
				if (!tile) continue;
				const canvas = document.createElement("canvas");
				canvas.width = TILE_PIXEL_SIZE;
				canvas.height = TILE_PIXEL_SIZE;
				const context = canvas.getContext("2d", { willReadFrequently: true });
				if (!context) continue;
				context.drawImage(tile.canvas, 0, 0);
				context.globalCompositeOperation = "destination-in";
				context.scale(DOCUMENT_PIXEL_RATIO, DOCUMENT_PIXEL_RATIO);
				context.translate(-column * TILE_SIZE, -row * TILE_SIZE);
				context.fillStyle = "#000";
				tracePolygon(context, points);
				context.fill();
				if (!hasVisiblePixels(context)) continue;
				fragments.push({
					canvas,
					left: column * TILE_SIZE,
					top: row * TILE_SIZE,
				});
			}
		}
		return fragments;
	}

	cutSelection(
		points: readonly Pick<BoardPoint, "x" | "y">[],
		bounds: Bounds,
		transaction: TileTransaction,
	) {
		if (points.length < 3) return;
		const left = clamp(bounds.left, 0, BOARD_SIZE);
		const top = clamp(bounds.top, 0, BOARD_SIZE);
		const right = clamp(bounds.right, 0, BOARD_SIZE);
		const bottom = clamp(bounds.bottom, 0, BOARD_SIZE);
		if (right <= left || bottom <= top) return;
		const firstColumn = clamp(Math.floor(left / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastColumn = clamp(Math.floor((right - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);
		const firstRow = clamp(Math.floor(top / TILE_SIZE), 0, TILE_COUNT - 1);
		const lastRow = clamp(Math.floor((bottom - Number.EPSILON) / TILE_SIZE), 0, TILE_COUNT - 1);

		for (let row = firstRow; row <= lastRow; row += 1) {
			for (let column = firstColumn; column <= lastColumn; column += 1) {
				const key = tileKey(column, row);
				const tile = this.#tiles.get(key);
				if (!tile) continue;
				if (!transaction.before.has(key)) {
					transaction.before.set(
						key,
						tile.context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE),
					);
				}
				tile.context.save();
				tile.context.translate(-column * TILE_SIZE, -row * TILE_SIZE);
				tile.context.globalCompositeOperation = "destination-out";
				tracePolygon(tile.context, points);
				tile.context.fill();
				tile.context.restore();
				transaction.changed.add(key);
			}
		}
		this.#layer.batchDraw();
	}

	pasteSelection(
		fragments: readonly SelectionFragment[],
		transform: AffineTransform,
		transaction: TileTransaction,
	) {
		for (const fragment of fragments) {
			this.mutate(
				transformBounds(
					{
						left: fragment.left,
						top: fragment.top,
						right: fragment.left + TILE_SIZE,
						bottom: fragment.top + TILE_SIZE,
					},
					transform,
				),
				transaction,
				(context) => {
					context.imageSmoothingEnabled = true;
					context.imageSmoothingQuality = "high";
					context.transform(
						transform.a,
						transform.b,
						transform.c,
						transform.d,
						transform.e,
						transform.f,
					);
					context.drawImage(fragment.canvas, fragment.left, fragment.top, TILE_SIZE, TILE_SIZE);
				},
			);
		}
	}

	pasteImage(
		image: CanvasImageSource,
		width: number,
		height: number,
		transform: AffineTransform,
		transaction: TileTransaction,
	) {
		this.mutate(
			transformBounds({ left: 0, top: 0, right: width, bottom: height }, transform),
			transaction,
			(context) => {
				context.imageSmoothingEnabled = true;
				context.imageSmoothingQuality = "high";
				context.transform(
					transform.a,
					transform.b,
					transform.c,
					transform.d,
					transform.e,
					transform.f,
				);
				context.drawImage(image, 0, 0, width, height);
			},
		);
	}

	commit(transaction: TileTransaction): TilePatch[] {
		const patches: TilePatch[] = [];
		for (const key of transaction.changed) {
			const tile = this.#tiles.get(key);
			const image = tile?.context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE) ?? null;
			const after = image && pixelDataHasVisiblePixels(image.data) ? image : null;
			if (tile && !after) {
				tile.node.destroy();
				this.#tiles.delete(key);
			}
			const before = transaction.before.get(key) ?? null;
			if (imageDataEquals(before, after)) continue;
			patches.push({
				key,
				before,
				after,
			});
		}
		this.#layer.batchDraw();
		return patches;
	}

	hasContent() {
		return this.#tiles.size > 0;
	}

	rollback(transaction: TileTransaction) {
		for (const [key, image] of transaction.before) this.#restore(key, image);
		this.#layer.batchDraw();
	}

	apply(patches: readonly TilePatch[], side: "before" | "after") {
		for (const patch of patches) this.#restore(patch.key, patch[side]);
		this.#layer.batchDraw();
	}

	clear(transaction: TileTransaction) {
		for (const [key, tile] of this.#tiles) {
			transaction.before.set(
				key,
				tile.context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE),
			);
			transaction.changed.add(key);
			tile.context.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
		}
		this.#layer.batchDraw();
	}

	exportPng(background: BoardBackground) {
		return encodeTiledPng({
			width: BOARD_SIZE * DOCUMENT_PIXEL_RATIO,
			height: BOARD_SIZE * DOCUMENT_PIXEL_RATIO,
			tileSize: TILE_PIXEL_SIZE,
			background,
			getTilePixels: (column, row) => {
				const tile = this.#tiles.get(tileKey(column, row));
				return tile ? tile.context.getImageData(0, 0, TILE_PIXEL_SIZE, TILE_PIXEL_SIZE).data : null;
			},
		});
	}

	destroy() {
		for (const tile of this.#tiles.values()) tile.node.destroy();
		this.#tiles.clear();
	}

	#createTile(column: number, row: number) {
		const canvas = document.createElement("canvas");
		canvas.width = TILE_PIXEL_SIZE;
		canvas.height = TILE_PIXEL_SIZE;
		const context = canvas.getContext("2d", { willReadFrequently: true });
		if (!context) throw new Error("Canvas 2D is unavailable");
		context.scale(DOCUMENT_PIXEL_RATIO, DOCUMENT_PIXEL_RATIO);

		const node = new Konva.Image({
			image: canvas,
			listening: false,
			perfectDrawEnabled: false,
		});
		this.#layer.add(node);

		const tile = { column, row, canvas, context, node };
		this.#tiles.set(tileKey(column, row), tile);
		this.#positionNode(tile);
		return tile;
	}

	#positionNode(tile: Tile) {
		const left = snapDocumentCoordinate(
			tile.column * TILE_SIZE,
			this.#displayScale,
			this.#displayOffsetX,
			this.#displayPixelRatio,
		);
		const top = snapDocumentCoordinate(
			tile.row * TILE_SIZE,
			this.#displayScale,
			this.#displayOffsetY,
			this.#displayPixelRatio,
		);
		const right = snapDocumentCoordinate(
			(tile.column + 1) * TILE_SIZE,
			this.#displayScale,
			this.#displayOffsetX,
			this.#displayPixelRatio,
		);
		const bottom = snapDocumentCoordinate(
			(tile.row + 1) * TILE_SIZE,
			this.#displayScale,
			this.#displayOffsetY,
			this.#displayPixelRatio,
		);
		tile.node.position({
			x: left,
			y: top,
		});
		tile.node.size({
			width: right - left,
			height: bottom - top,
		});
	}

	#restore(key: string, image: ImageData | null) {
		const existing = this.#tiles.get(key);
		if (!image) {
			existing?.node.destroy();
			this.#tiles.delete(key);
			return;
		}

		const { column, row } = parseTileKey(key);
		const tile = existing ?? this.#createTile(column, row);
		tile.context.save();
		tile.context.setTransform(1, 0, 0, 1, 0, 0);
		tile.context.putImageData(image, 0, 0);
		tile.context.restore();
	}
}
