import { inflate } from "pako";
import { describe, expect, it } from "vitest";
import { encodeTiledPng } from "./PngExporter";

function concatenate(chunks: readonly Uint8Array[]) {
	const result = new Uint8Array(chunks.reduce((length, chunk) => length + chunk.length, 0));
	let offset = 0;
	for (const chunk of chunks) {
		result.set(chunk, offset);
		offset += chunk.length;
	}
	return result;
}

async function decodeScanlines(blob: Blob) {
	const png = new Uint8Array(await blob.arrayBuffer());
	const idat: Uint8Array[] = [];
	let offset = 8;
	while (offset < png.length) {
		const length = new DataView(png.buffer, png.byteOffset + offset, 4).getUint32(0);
		const type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
		if (type === "IDAT") idat.push(png.subarray(offset + 8, offset + 8 + length));
		offset += 12 + length;
	}
	return inflate(concatenate(idat));
}

function scanlinePixel(scanlines: Uint8Array, width: number, x: number, y: number) {
	const offset = y * (1 + width * 3) + 1 + x * 3;
	return [...scanlines.subarray(offset, offset + 3)];
}

describe("tiled PNG export", () => {
	it("encodes document pixels over an opaque white background", async () => {
		const pixels = [
			new Uint8ClampedArray([255, 0, 0, 255]),
			new Uint8ClampedArray([0, 0, 255, 128]),
		];
		const blob = await encodeTiledPng({
			width: 3,
			height: 1,
			tileSize: 1,
			getTilePixels: (column) => pixels[column] ?? null,
		});
		const png = new Uint8Array(await blob.arrayBuffer());
		expect([...png.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);

		const idat: Uint8Array[] = [];
		let offset = 8;
		while (offset < png.length) {
			const length = new DataView(png.buffer, png.byteOffset + offset, 4).getUint32(0);
			const type = String.fromCharCode(...png.subarray(offset + 4, offset + 8));
			const data = png.subarray(offset + 8, offset + 8 + length);
			if (type === "IHDR") {
				const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
				expect(view.getUint32(0)).toBe(3);
				expect(view.getUint32(4)).toBe(1);
				expect(data[8]).toBe(8);
				expect(data[9]).toBe(2);
			}
			if (type === "IDAT") idat.push(data);
			offset += 12 + length;
		}

		expect([...inflate(concatenate(idat))]).toEqual([0, 255, 0, 0, 127, 127, 255, 255, 255, 255]);
		expect(blob.type).toBe("image/png");
	});

	it("encodes the selected paper pattern below document pixels", async () => {
		const dimensions = 110;
		const backgrounds = ["line", "dot", "note"] as const;
		const scanlines = await Promise.all(
			backgrounds.map(async (background) =>
				decodeScanlines(
					await encodeTiledPng({
						width: dimensions,
						height: dimensions,
						tileSize: dimensions,
						background,
						getTilePixels: () => null,
					}),
				),
			),
		);

		expect(scanlinePixel(scanlines[0]!, dimensions, 0, 12)).toEqual([255, 255, 255]);
		expect(scanlinePixel(scanlines[0]!, dimensions, 12, 12)).toEqual([255, 255, 255]);
		expect(scanlinePixel(scanlines[0]!, dimensions, 24, 12)).toEqual([253, 254, 255]);
		expect(scanlinePixel(scanlines[0]!, dimensions, 25, 12)).toEqual([245, 249, 255]);
		expect(scanlinePixel(scanlines[0]!, dimensions, 12, 25)).toEqual([245, 249, 255]);
		expect(scanlinePixel(scanlines[1]!, dimensions, 12, 12)).toEqual([229, 239, 255]);
		expect(scanlinePixel(scanlines[1]!, dimensions, 6, 6)).toEqual([255, 255, 255]);
		expect(scanlinePixel(scanlines[2]!, dimensions, 12, 0)).toEqual([250, 247, 239]);
		expect(scanlinePixel(scanlines[2]!, dimensions, 12, 12)).toEqual([250, 247, 239]);
		expect(scanlinePixel(scanlines[2]!, dimensions, 12, 54)).toEqual([238, 233, 224]);
	});

	it("composites translucent document pixels over the selected paper", async () => {
		const blob = await encodeTiledPng({
			width: 1,
			height: 4,
			tileSize: 1,
			background: "note",
			getTilePixels: (_column, row) => (row === 3 ? new Uint8ClampedArray([0, 0, 255, 128]) : null),
		});
		const scanlines = await decodeScanlines(blob);

		expect(scanlinePixel(scanlines, 1, 0, 3)).toEqual([125, 123, 247]);
	});
});
