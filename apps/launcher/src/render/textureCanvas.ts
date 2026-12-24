import type { Texture } from "pixi.js";

export type TextureCanvasFactory = () => HTMLCanvasElement;

export function browserTextureCanvasFactory() {
	return document.createElement("canvas");
}

export function createTextureCanvas(factory: TextureCanvasFactory, size: number) {
	const canvas = factory();
	canvas.width = size;
	canvas.height = size;
	const context = canvas.getContext("2d");
	if (!context) throw new Error("Icon texture preprocessing requires a Canvas 2D context");
	// Browser resampling adapter for the original filtered/anti-aliased Paint.
	// This controls implementation quality, not Launcher geometry or blur inputs.
	context.imageSmoothingEnabled = true;
	context.imageSmoothingQuality = "high";
	return { canvas, context };
}

export function drawTextureToCanvas(
	context: CanvasRenderingContext2D,
	texture: Texture,
	x: number,
	y: number,
	width: number,
	height: number,
) {
	const resource = texture.source.resource as CanvasImageSource | undefined;
	if (!resource) throw new Error("Icon texture source is not drawable");
	const frame = texture.frame;
	context.drawImage(resource, frame.x, frame.y, frame.width, frame.height, x, y, width, height);
}
