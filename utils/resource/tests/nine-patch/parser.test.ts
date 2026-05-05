import { parseNinePatchImage } from "@sos/utils-resource/nine-patch";
import { describe, expect, it } from "vitest";
import { createNinePatchImage } from "./utils";

describe("parse nine patch image", () => {
	it("1 segments in x axis, 1 segments in y axis", async () => {
		const image = await createNinePatchImage(100, 100, [], [], [], []);

		const result = await parseNinePatchImage(image);

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [{ start: 0, end: 100, stretchable: false }],
			stretchableY: [{ start: 0, end: 100, stretchable: false }],
			drawableX: [{ start: 0, end: 100, drawable: false }],
			drawableY: [{ start: 0, end: 100, drawable: false }],
			purposeResolution: expect.any(Number),
		});
	});

	it("2 segments in x axis, 2 segments in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[[0, 50]],
			[[50, 100]],
			[[0, 50]],
			[[50, 100]],
		);

		const result = await parseNinePatchImage(image);

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [
				{ start: 0, end: 50, stretchable: true },
				{ start: 50, end: 100, stretchable: false },
			],
			stretchableY: [
				{ start: 0, end: 50, stretchable: false },
				{ start: 50, end: 100, stretchable: true },
			],
			drawableX: [
				{ start: 0, end: 50, drawable: true },
				{ start: 50, end: 100, drawable: false },
			],
			drawableY: [
				{ start: 0, end: 50, drawable: false },
				{ start: 50, end: 100, drawable: true },
			],
			purposeResolution: expect.any(Number),
		});
	});

	it("5 segment in x axis, 5 segment in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[
				[40, 50],
				[60, 70],
			],
			[
				[40, 50],
				[60, 70],
			],
			[
				[40, 50],
				[60, 70],
			],
			[
				[40, 50],
				[60, 70],
			],
		);

		const result = await parseNinePatchImage(image);

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [
				{ start: 0, end: 40, stretchable: false },
				{ start: 40, end: 50, stretchable: true },
				{ start: 50, end: 60, stretchable: false },
				{ start: 60, end: 70, stretchable: true },
				{ start: 70, end: 100, stretchable: false },
			],
			stretchableY: [
				{ start: 0, end: 40, stretchable: false },
				{ start: 40, end: 50, stretchable: true },
				{ start: 50, end: 60, stretchable: false },
				{ start: 60, end: 70, stretchable: true },
				{ start: 70, end: 100, stretchable: false },
			],
			drawableX: [
				{ start: 0, end: 40, drawable: false },
				{ start: 40, end: 50, drawable: true },
				{ start: 50, end: 60, drawable: false },
				{ start: 60, end: 70, drawable: true },
				{ start: 70, end: 100, drawable: false },
			],
			drawableY: [
				{ start: 0, end: 40, drawable: false },
				{ start: 40, end: 50, drawable: true },
				{ start: 50, end: 60, drawable: false },
				{ start: 60, end: 70, drawable: true },
				{ start: 70, end: 100, drawable: false },
			],
			purposeResolution: expect.any(Number),
		});
	});

	it("ignore leading and trailing one pixel area", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[
				[0, 1],
				[40, 60],
				[99, 100],
			],
			[
				[0, 1],
				[40, 60],
				[99, 100],
			],
			[],
			[],
		);

		const result = await parseNinePatchImage(image, {
			"stretchable.x": { ignoreLeadingOnePixelArea: true, ignoreTrailingOnePixelArea: true },
			"stretchable.y": { ignoreLeadingOnePixelArea: true, ignoreTrailingOnePixelArea: true },
		});

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [
				{ start: 0, end: 40, stretchable: false },
				{ start: 40, end: 60, stretchable: true },
				{ start: 60, end: 100, stretchable: false },
			],
			stretchableY: [
				{ start: 0, end: 40, stretchable: false },
				{ start: 40, end: 60, stretchable: true },
				{ start: 60, end: 100, stretchable: false },
			],
			drawableX: [{ start: 0, end: 100, drawable: false }],
			drawableY: [{ start: 0, end: 100, drawable: false }],
			purposeResolution: expect.any(Number),
		});
	});

	it("ignore stretchable area", async () => {
		const image = await createNinePatchImage(100, 100, [[40, 60]], [[40, 60]], [], []);

		const result = await parseNinePatchImage(image, {
			"stretchable.x": { ignore: true },
			"stretchable.y": { ignore: true },
		});

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [{ start: 0, end: 100, stretchable: false }],
			stretchableY: [{ start: 0, end: 100, stretchable: false }],
			drawableX: [{ start: 0, end: 100, drawable: false }],
			drawableY: [{ start: 0, end: 100, drawable: false }],
			purposeResolution: expect.any(Number),
		});
	});
});
