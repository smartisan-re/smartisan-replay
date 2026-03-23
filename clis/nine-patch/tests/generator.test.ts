import { random } from "es-toolkit/math";
import { describe, expect, it } from "vitest";
import { generateNinePatchComponent } from "@/libs/generator";
import { createNinePatchImage } from "./utils";

describe("generate nine patch component", () => {
	it("border-image component: 2 segment in x axis, 2 segment in y axis, stretchable in leading edge", async () => {
		const imageWidth = 100;
		const imageHeight = 100;
		const stretchableXStart = 0;
		const stretchableXEnd = Math.floor(random(stretchableXStart + 1, imageWidth));
		const stretchableYStart = 0;
		const stretchableYEnd = Math.floor(random(stretchableYStart + 1, imageHeight));
		const image = await createNinePatchImage(
			imageWidth,
			imageHeight,
			[[stretchableXStart, stretchableXEnd]],
			[[stretchableYStart, stretchableYEnd]],
			[[stretchableXStart, stretchableXEnd]],
			[[stretchableYStart, stretchableYEnd]],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
				`\\s+`,
				`${stretchableYStart}px ${imageWidth - stretchableXEnd}px ${imageHeight - stretchableYEnd}px ${stretchableXStart}px`,
			].join(""),
		);

		const expectLayoutCssRegExp = new RegExp(
			`padding: ${stretchableYStart}px ${imageWidth - stretchableXEnd}px ${imageHeight - stretchableYEnd}px ${stretchableXStart}px;`,
		);

		expect(result.css).toMatch(expectCssRegExp);
		expect(result.css).toMatch(expectLayoutCssRegExp);
	});

	it("border-image component: 2 segment in x axis, 2 segment in y axis, stretchable in trailing edge, drawable is inherit from stretchable", async () => {
		const imageWidth = 100;
		const imageHeight = 100;
		const stretchableXStart = Math.floor(random(imageWidth - 2));
		const stretchableXEnd = 100;
		const stretchableYStart = Math.floor(random(imageHeight - 2));
		const stretchableYEnd = 100;
		const image = await createNinePatchImage(
			imageWidth,
			imageHeight,
			[[stretchableXStart, stretchableXEnd]],
			[[stretchableYStart, stretchableYEnd]],
			[],
			[],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
				`\\s+`,
				`${stretchableYStart}px ${imageWidth - stretchableXEnd}px ${imageHeight - stretchableYEnd}px ${stretchableXStart}px`,
			].join(""),
		);

		expect(result).toEqual({
			css: expect.stringMatching(expectCssRegExp),
			tsx: expect.any(String),
			slices: expect.any(Array),
		});
	});

	it("border-image component: 3 segment in x axis, 3 segment in y axis", async () => {
		const imageWidth = 100;
		const imageHeight = 100;
		const stretchableXStart = Math.floor(random(imageWidth - 2));
		const stretchableXEnd = Math.floor(random(stretchableXStart + 1, imageWidth));
		const stretchableYStart = Math.floor(random(imageHeight - 2));
		const stretchableYEnd = Math.floor(random(stretchableYStart + 1, imageHeight));
		const image = await createNinePatchImage(
			imageWidth,
			imageHeight,
			[[stretchableXStart, stretchableXEnd]],
			[[stretchableYStart, stretchableYEnd]],
			[[stretchableXStart, stretchableXEnd]],
			[[stretchableYStart, stretchableYEnd]],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
				`\\s+`,
				`${stretchableYStart}px ${imageWidth - stretchableXEnd}px ${imageHeight - stretchableYEnd}px ${stretchableXStart}px`,
			].join(""),
		);

		const expectLayoutCssRegExp = new RegExp(
			`padding: ${stretchableYStart}px ${imageWidth - stretchableXEnd}px ${imageHeight - stretchableYEnd}px ${stretchableXStart}px;`,
		);

		expect(result.css).toMatch(expectCssRegExp);
		expect(result.css).toMatch(expectLayoutCssRegExp);
	});

	it("flex component: 1 segment in x axis, 4 segment in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[],
			[
				[0, 25],
				[50, 75],
			],
			[],
			[
				[0, 25],
				[50, 75],
			],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`flex: 25 1 25px;`,
				".+",
				`flex: 0 0 25px;`,
				".+",
				`flex: 25 1 25px;`,
				".+",
				`flex: 0 0 25px;`,
			].join(""),
			"s",
		);

		const expectLayoutCssRegExp = new RegExp(`padding: 0px 0px 25px 0px;`);

		expect(result.css).toMatch(expectCssRegExp);
		expect(result.css).toMatch(expectLayoutCssRegExp);
	});

	it("flex component: 4 segment in x axis, 1 segment in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[
				[0, 25],
				[50, 75],
			],
			[],
			[
				[0, 25],
				[50, 75],
			],
			[],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`flex: 25 1 25px;`,
				".+",
				`flex: 0 0 25px;`,
				".+",
				`flex: 25 1 25px;`,
				".+",
				`flex: 0 0 25px;`,
			].join(""),
			"s",
		);

		const expectLayoutCssRegExp = new RegExp(`padding: 0px 25px 0px 0px;`);

		expect(result.css).toMatch(expectCssRegExp);
		expect(result.css).toMatch(expectLayoutCssRegExp);
	});

	it("grid component: 4 segment in x axis, 4 segment in y axis", async () => {
		const image = await createNinePatchImage(
			100,
			100,
			[
				[0, 25],
				[50, 75],
			],
			[
				[25, 50],
				[75, 100],
			],
			[
				[0, 25],
				[50, 75],
			],
			[
				[25, 50],
				[75, 100],
			],
		);

		const result = await generateNinePatchComponent(image, "NpTest");

		const expectCssRegExp = new RegExp(
			[
				`grid-template-columns: 25fr 25px 25fr 25px;`,
				".+",
				`grid-template-rows: 25px 25fr 25px 25fr;`,
			].join(""),
			"s",
		);

		const expectLayoutCssRegExp = new RegExp(`padding: 25px 25px 0px 0px;`);

		expect(result.css).toMatch(expectCssRegExp);
		expect(result.css).toMatch(expectLayoutCssRegExp);
	});
});
