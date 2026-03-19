import { describe, expect, it } from "vitest";
import { parseNinePatchImage } from "@/libs/parser";
import { createNinePatchImage } from "./utils";

describe("parse nine patch image", () => {
	it("0 segment in x axis, 0 segment in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[
				[40, 50],
				[60, 100],
			],
			[
				[0, 10],
				[50, 100],
			],
			[[0, 90]],
			[[0, 90]],
		);

		const result = await parseNinePatchImage(image);

		expect(result).toEqual({
			width: 100,
			height: 100,
			stretchableX: [
				{ start: 0, end: 40, stretchable: false },
				{ start: 40, end: 50, stretchable: true },
				{ start: 50, end: 60, stretchable: false },
				{ start: 60, end: 100, stretchable: true },
			],
			stretchableY: [
				{ start: 0, end: 10, stretchable: true },
				{ start: 10, end: 50, stretchable: false },
				{ start: 50, end: 100, stretchable: true },
			],
			drawableX: [
				{ start: 0, end: 90, drawable: true },
				{ start: 90, end: 100, drawable: false },
			],
			drawableY: [
				{ start: 0, end: 90, drawable: true },
				{ start: 90, end: 100, drawable: false },
			],
		});
	});
});
