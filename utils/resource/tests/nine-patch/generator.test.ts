import { generateNinePatchComponent } from "@sos/utils-resource/nine-patch";
import { random } from "es-toolkit/math";
import { describe, expect, it } from "vitest";
import { createNinePatchImage } from "./utils";

describe("generate nine patch component", () => {
	describe("border-image", () => {
		it("2 segment in x axis, 2 segment in y axis, stretchable in leading edge", async () => {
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

			const result = await generateNinePatchComponent(image);

			const expectCssRegExp = new RegExp(
				[
					`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
					`\\s+`,
					`dp\\(${stretchableYStart}\\) dp\\(${imageWidth - stretchableXEnd}\\) dp\\(${imageHeight - stretchableYEnd}\\) dp\\(${stretchableXStart}\\)`,
				].join(""),
			);

			const expectMetaCssRegExp1 = new RegExp(
				`--rsc-padding-inline-start: #{dp\\(${stretchableXStart}\\)};`,
			);
			const expectMetaCssRegExp2 = new RegExp(
				`--rsc-padding-inline-end: #{dp\\(${imageWidth - stretchableXEnd}\\)};`,
			);
			const expectMetaCssRegExp3 = new RegExp(
				`--rsc-padding-block-start: #{dp\\(${stretchableYStart}\\)};`,
			);
			const expectMetaCssRegExp4 = new RegExp(
				`--rsc-padding-block-end: #{dp\\(${imageHeight - stretchableYEnd}\\)};`,
			);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
		});

		it("2 segment in x axis, 2 segment in y axis, stretchable in trailing edge, drawable is inherit from stretchable", async () => {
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

			const result = await generateNinePatchComponent(image);

			const expectCssRegExp = new RegExp(
				[
					`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
					`\\s+`,
					`dp\\(${stretchableYStart}\\) dp\\(${imageWidth - stretchableXEnd}\\) dp\\(${imageHeight - stretchableYEnd}\\) dp\\(${stretchableXStart}\\)`,
				].join(""),
			);

			expect(result.scss).toMatch(expectCssRegExp);
		});

		it("3 segment in x axis, 3 segment in y axis", async () => {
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

			const result = await generateNinePatchComponent(image);

			const expectCssRegExp = new RegExp(
				[
					`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
					`\\s+`,
					`dp\\(${stretchableYStart}\\) dp\\(${imageWidth - stretchableXEnd}\\) dp\\(${imageHeight - stretchableYEnd}\\) dp\\(${stretchableXStart}\\)`,
				].join(""),
			);

			const expectMetaCssRegExp1 = new RegExp(
				`--rsc-padding-inline-start: #{dp\\(${stretchableXStart}\\)};`,
			);
			const expectMetaCssRegExp2 = new RegExp(
				`--rsc-padding-inline-end: #{dp\\(${imageWidth - stretchableXEnd}\\)};`,
			);
			const expectMetaCssRegExp3 = new RegExp(
				`--rsc-padding-block-start: #{dp\\(${stretchableYStart}\\)};`,
			);
			const expectMetaCssRegExp4 = new RegExp(
				`--rsc-padding-block-end: #{dp\\(${imageHeight - stretchableYEnd}\\)};`,
			);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
		});

		it("3 segment in x axis, 3 segment in y axis, xxhdpi", async () => {
			const imageWidth = 100;
			const imageHeight = 100;
			const stretchableXStart = 12;
			const stretchableXEnd = 22;
			const stretchableYStart = 36;
			const stretchableYEnd = 46;
			const image = await createNinePatchImage(
				imageWidth,
				imageHeight,
				[[stretchableXStart, stretchableXEnd]],
				[[stretchableYStart, stretchableYEnd]],
				[[stretchableXStart, stretchableXEnd]],
				[[stretchableYStart, stretchableYEnd]],
			);

			const result = await generateNinePatchComponent(image, {
				purposeResolution: 480,
			});

			const scale = 480 / 160;

			const expectCssRegExp = new RegExp(
				[
					`${stretchableYStart} ${imageWidth - stretchableXEnd} ${imageHeight - stretchableYEnd} ${stretchableXStart} fill /`,
					`\\s+`,
					`dp\\(${stretchableYStart / scale}\\) dp\\(${(imageWidth - stretchableXEnd) / scale}\\) dp\\(${(imageHeight - stretchableYEnd) / scale}\\) dp\\(${stretchableXStart / scale}\\)`,
				].join(""),
			);

			const expectMetaCssRegExp1 = new RegExp(
				`--rsc-padding-inline-start: #{dp\\(${stretchableXStart / scale}\\)};`,
			);
			const expectMetaCssRegExp2 = new RegExp(
				`--rsc-padding-inline-end: #{dp\\(${(imageWidth - stretchableXEnd) / scale}\\)};`,
			);
			const expectMetaCssRegExp3 = new RegExp(
				`--rsc-padding-block-start: #{dp\\(${stretchableYStart / scale}\\)};`,
			);
			const expectMetaCssRegExp4 = new RegExp(
				`--rsc-padding-block-end: #{dp\\(${(imageHeight - stretchableYEnd) / scale}\\)};`,
			);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
		});
	});

	describe("flex", () => {
		it("1 segment in x axis, 4 segment in y axis", async () => {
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

			const result = await generateNinePatchComponent(image);

			const expectCssRegExp = new RegExp(
				[
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
					".+",
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
				].join(""),
				"s",
			);

			const expectMetaCssRegExp1 = new RegExp(`--rsc-padding-inline-start: #{dp\\(0\\)};`);
			const expectMetaCssRegExp2 = new RegExp(`--rsc-padding-inline-end: #{dp\\(0\\)};`);
			const expectMetaCssRegExp3 = new RegExp(`--rsc-padding-block-start: #{dp\\(0\\)};`);
			const expectMetaCssRegExp4 = new RegExp(`--rsc-padding-block-end: #{dp\\(25\\)};`);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
			expect(result.slices.length).toBe(4);
		});

		it("4 segment in x axis, 1 segment in y axis", async () => {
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

			const result = await generateNinePatchComponent(image);

			const expectCssRegExp = new RegExp(
				[
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
					".+",
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
				].join(""),
				"s",
			);

			const expectMetaCssRegExp1 = new RegExp(`--rsc-padding-inline-start: #{dp\\(0\\)};`);
			const expectMetaCssRegExp2 = new RegExp(`--rsc-padding-inline-end: #{dp\\(25\\)};`);
			const expectMetaCssRegExp3 = new RegExp(`--rsc-padding-block-start: #{dp\\(0\\)};`);
			const expectMetaCssRegExp4 = new RegExp(`--rsc-padding-block-end: #{dp\\(0\\)};`);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
			expect(result.slices.length).toBe(4);
		});

		it("generate with ignore", async () => {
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

			const result = await generateNinePatchComponent(image, { "stretchable.y": { ignore: true } });

			const expectCssRegExp = new RegExp(
				[
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
					".+",
					`flex: 25 1 dp\\(25\\);`,
					".+",
					`flex: 0 0 dp\\(25\\);`,
				].join(""),
				"s",
			);

			const expectMetaCssRegExp1 = new RegExp(`--rsc-padding-inline-start: #{dp\\(0\\)};`);
			const expectMetaCssRegExp2 = new RegExp(`--rsc-padding-inline-end: #{dp\\(25\\)};`);
			const expectMetaCssRegExp3 = new RegExp(`--rsc-padding-block-start: #{dp\\(25\\)};`);
			const expectMetaCssRegExp4 = new RegExp(`--rsc-padding-block-end: #{dp\\(0\\)};`);

			expect(result.scss).toMatch(expectCssRegExp);
			expect(result.scss).toMatch(expectMetaCssRegExp1);
			expect(result.scss).toMatch(expectMetaCssRegExp2);
			expect(result.scss).toMatch(expectMetaCssRegExp3);
			expect(result.scss).toMatch(expectMetaCssRegExp4);
			expect(result.slices.length).toBe(4);
		});

		// TODO: with dpi scale
	});

	describe("grid", () => {
		describe("4 segment in x axis, 4 segment in y axis", async () => {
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

			it("generate", async () => {
				const result = await generateNinePatchComponent(image);

				const expectCssRegExp = new RegExp(
					[
						`grid-template-columns: 25fr dp\\(25\\) 25fr dp\\(25\\);`,
						".+",
						`grid-template-rows: dp\\(25\\) 25fr dp\\(25\\) 25fr;`,
					].join(""),
					"s",
				);

				const expectMetaCssRegExp1 = new RegExp(`--rsc-padding-inline-start: #{dp\\(0\\)};`);
				const expectMetaCssRegExp2 = new RegExp(`--rsc-padding-inline-end: #{dp\\(25\\)};`);
				const expectMetaCssRegExp3 = new RegExp(`--rsc-padding-block-start: #{dp\\(25\\)};`);
				const expectMetaCssRegExp4 = new RegExp(`--rsc-padding-block-end: #{dp\\(0\\)};`);

				expect(result.scss).toMatch(expectCssRegExp);
				expect(result.scss).toMatch(expectMetaCssRegExp1);
				expect(result.scss).toMatch(expectMetaCssRegExp2);
				expect(result.scss).toMatch(expectMetaCssRegExp3);
				expect(result.scss).toMatch(expectMetaCssRegExp4);
				expect(result.slices.length).toBe(16);
			});

			// TODO: with dpi scale
		});
	});
});
