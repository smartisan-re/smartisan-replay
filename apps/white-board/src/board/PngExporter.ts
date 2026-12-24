import { Deflate } from "pako/browser/deflate";
import { backgroundPatternMetrics } from "./Background";
import type { BoardBackground } from "./model";

interface TiledPngOptions {
	width: number;
	height: number;
	tileSize: number;
	background?: BoardBackground;
	getTilePixels: (column: number, row: number) => Uint8ClampedArray | null;
}

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
const PNG_COLOR_TYPE_RGB = 2;
const PNG_FILTER_NONE = 0;
const CRC_TABLE = createCrcTable();

function createCrcTable() {
	const table = new Uint32Array(256);
	for (let index = 0; index < table.length; index += 1) {
		let value = index;
		for (let bit = 0; bit < 8; bit += 1) {
			value = value & 1 ? 0xedb8_8320 ^ (value >>> 1) : value >>> 1;
		}
		table[index] = value >>> 0;
	}
	return table;
}

function updateCrc(crc: number, bytes: Uint8Array) {
	let value = crc;
	for (const byte of bytes) value = CRC_TABLE[(value ^ byte) & 0xff]! ^ (value >>> 8);
	return value;
}

function chunkParts(
	type: readonly [number, number, number, number],
	data: Uint8Array<ArrayBuffer>,
): BlobPart[] {
	const header = new Uint8Array(8);
	const headerView = new DataView(header.buffer);
	headerView.setUint32(0, data.byteLength);
	header.set(type, 4);
	let crc = updateCrc(0xffff_ffff, header.subarray(4));
	crc = updateCrc(crc, data) ^ 0xffff_ffff;
	const footer = new Uint8Array(4);
	new DataView(footer.buffer).setUint32(0, crc >>> 0);
	return [header, data, footer];
}

function imageHeader(width: number, height: number) {
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	header[8] = 8;
	header[9] = PNG_COLOR_TYPE_RGB;
	return header;
}

function intervalCoverage(coordinate: number, start: number, size: number) {
	return Math.max(0, Math.min(coordinate + 1, start + size) - Math.max(coordinate, start));
}

function lineCoverage(coordinate: number, spacing: number, size: number, count: number) {
	const nearest = Math.round((coordinate + 0.5) / spacing);
	let coverage = 0;
	for (let index = nearest - 1; index <= nearest + 1; index += 1) {
		if (index < 1 || index > count) continue;
		coverage = Math.max(coverage, intervalCoverage(coordinate, index * spacing - size / 2, size));
	}
	return Math.min(1, coverage);
}

function dotCoverage(coordinate: number, spacing: number, size: number, count: number) {
	const firstCenter = spacing / 2 + size / 2;
	const nearest = Math.round((coordinate + 0.5 - firstCenter) / spacing);
	let coverage = 0;
	for (let index = nearest - 1; index <= nearest + 1; index += 1) {
		if (index < 0 || index > count) continue;
		coverage = Math.max(
			coverage,
			intervalCoverage(coordinate, spacing / 2 + index * spacing, size),
		);
	}
	return Math.min(1, coverage);
}

function fillBackgroundScanline(
	scanline: Uint8Array,
	width: number,
	height: number,
	background: BoardBackground,
	y: number,
) {
	if (background === "white") {
		scanline.fill(255);
		return;
	}

	const config = backgroundPatternMetrics(background);
	const columnCount = Math.floor(width / config.spacing);
	const rowCount = Math.floor(height / config.spacing);
	const yCoverage =
		background === "dot"
			? dotCoverage(y, config.spacing, config.markSize, rowCount)
			: lineCoverage(y, config.spacing, config.markSize, rowCount);

	for (let x = 0, offset = 0; x < width; x += 1, offset += 3) {
		let coverage = yCoverage;
		if (background === "dot") {
			coverage *= dotCoverage(x, config.spacing, config.markSize, columnCount);
		} else if (background === "line") {
			const xCoverage = lineCoverage(x, config.spacing, config.markSize, columnCount);
			coverage = coverage + xCoverage - coverage * xCoverage;
		}
		for (let channel = 0; channel < 3; channel += 1) {
			const base = config.baseRgb[channel]!;
			const mark = config.markRgb[channel]!;
			scanline[offset + channel] = Math.round(base + (mark - base) * coverage);
		}
	}
}

function writePixelsOverBackground(
	target: Uint8Array,
	targetOffset: number,
	source: Uint8ClampedArray,
	sourceOffset: number,
	count: number,
) {
	let output = targetOffset;
	let input = sourceOffset;
	for (let index = 0; index < count; index += 1) {
		const alpha = source[input + 3]!;
		if (alpha === 255) {
			target[output] = source[input]!;
			target[output + 1] = source[input + 1]!;
			target[output + 2] = source[input + 2]!;
		} else if (alpha !== 0) {
			const inverseAlpha = 255 - alpha;
			target[output] = Math.floor(
				(source[input]! * alpha + target[output]! * inverseAlpha + 127) / 255,
			);
			target[output + 1] = Math.floor(
				(source[input + 1]! * alpha + target[output + 1]! * inverseAlpha + 127) / 255,
			);
			target[output + 2] = Math.floor(
				(source[input + 2]! * alpha + target[output + 2]! * inverseAlpha + 127) / 255,
			);
		}
		input += 4;
		output += 3;
	}
}

function yieldToBrowser() {
	return new Promise<void>((resolve) => setTimeout(resolve, 0));
}

export async function encodeTiledPng({
	width,
	height,
	tileSize,
	background = "white",
	getTilePixels,
}: TiledPngOptions) {
	if (width <= 0 || height <= 0 || tileSize <= 0) throw new Error("Invalid PNG dimensions");
	const columns = Math.ceil(width / tileSize);
	const rows = Math.ceil(height / tileSize);
	const compressedChunks: Uint8Array<ArrayBuffer>[] = [];
	const deflator = new Deflate({ level: 6, chunkSize: 256 * 1024 });
	deflator.onData = (chunk) => compressedChunks.push(chunk);
	const backgroundScanline = new Uint8Array(width * 3);

	const scanline = new Uint8Array(1 + width * 3);
	scanline[0] = PNG_FILTER_NONE;
	for (let tileRow = 0; tileRow < rows; tileRow += 1) {
		const tiles = Array.from({ length: columns }, (_, column) => getTilePixels(column, tileRow));
		const firstY = tileRow * tileSize;
		const rowHeight = Math.min(tileSize, height - firstY);
		for (let localY = 0; localY < rowHeight; localY += 1) {
			const y = firstY + localY;
			fillBackgroundScanline(backgroundScanline, width, height, background, y);
			scanline.set(backgroundScanline, 1);
			for (let column = 0; column < columns; column += 1) {
				const pixelCount = Math.min(tileSize, width - column * tileSize);
				const outputOffset = 1 + column * tileSize * 3;
				const tile = tiles[column];
				if (tile) {
					writePixelsOverBackground(
						scanline,
						outputOffset,
						tile,
						localY * tileSize * 4,
						pixelCount,
					);
				}
			}
			const isLast = firstY + localY === height - 1;
			if (!deflator.push(scanline, isLast)) {
				throw new Error(deflator.msg || "PNG compression failed");
			}
			if (localY > 0 && localY % 64 === 0) await yieldToBrowser();
		}
		await yieldToBrowser();
	}
	if (deflator.err) throw new Error(deflator.msg || "PNG compression failed");

	const parts: BlobPart[] = [
		PNG_SIGNATURE,
		...chunkParts([73, 72, 68, 82], imageHeader(width, height)),
	];
	for (const chunk of compressedChunks) parts.push(...chunkParts([73, 68, 65, 84], chunk));
	parts.push(...chunkParts([73, 69, 78, 68], new Uint8Array()));
	return new Blob(parts, { type: "image/png" });
}
