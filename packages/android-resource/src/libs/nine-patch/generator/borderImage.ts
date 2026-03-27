import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateBorderImageComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	buffer: Buffer<ArrayBufferLike>,
): Promise<{ scss: string; slices: { name: string; buffer: Buffer }[] }> {
	const { stretchableX, stretchableY } = ninePatchInfo;

	if (stretchableX.length > 3 || stretchableY.length > 3) {
		throw Error("");
	} else if (
		(stretchableX.length === 3 && stretchableX[0]?.stretchable) ||
		(stretchableY.length === 3 && stretchableY[0]?.stretchable)
	) {
		throw new Error("this image should processed by grid component");
	}

	const sliceUrl = `./${getSliceFileName(0, 0)}`;

	const minInlineSize = stretchableX.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const minBlockSize = stretchableY.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const layoutStyles = [
		...(minInlineSize
			? [
					`min-inline-size: ${convertPhysicalPxToCssPx(minInlineSize, ninePatchInfo.purposeResolution)}px;`,
				]
			: []),
		...(minBlockSize
			? [
					`min-block-size: ${convertPhysicalPxToCssPx(minBlockSize, ninePatchInfo.purposeResolution)}px;`,
				]
			: []),
		generateDrawableStyle(ninePatchInfo),
	];

	const inlineStyleNumberValues: {
		sliceStart?: number;
		sliceEnd?: number;
		widthStart?: number;
		widthEnd?: number;
	} = {};

	const blockStyleNumberValues: {
		sliceStart?: number;
		sliceEnd?: number;
		widthStart?: number;
		widthEnd?: number;
	} = {};

	for (const direction of ["inline", "block"] as const) {
		const directionStyles =
			direction === "inline" ? inlineStyleNumberValues : blockStyleNumberValues;
		const stretchableAxis = direction === "inline" ? stretchableX : stretchableY;

		if (stretchableAxis.length === 1) {
			if (!stretchableAxis[0]) throw Error("");

			directionStyles.sliceStart = stretchableAxis[0].stretchable
				? 0
				: stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.widthStart = stretchableAxis[0].stretchable
				? 0
				: stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.sliceEnd = 0;
			directionStyles.widthEnd = 0;
		} else if (stretchableAxis.length === 2) {
			if (!stretchableAxis[0] || !stretchableAxis[1]) throw Error("");

			directionStyles.sliceStart = stretchableAxis[0].stretchable
				? 0
				: stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.widthStart = stretchableAxis[0].stretchable
				? 0
				: stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.sliceEnd = stretchableAxis[1].stretchable
				? 0
				: stretchableAxis[1].end - stretchableAxis[1].start;
			directionStyles.widthEnd = stretchableAxis[1].stretchable
				? 0
				: stretchableAxis[1].end - stretchableAxis[1].start;
		} else if (stretchableAxis.length === 3) {
			if (!stretchableAxis[0] || !stretchableAxis[1] || !stretchableAxis[2]) throw Error("");

			directionStyles.sliceStart = stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.widthStart = stretchableAxis[0].end - stretchableAxis[0].start;
			directionStyles.sliceEnd = stretchableAxis[2].end - stretchableAxis[2].start;
			directionStyles.widthEnd = stretchableAxis[2].end - stretchableAxis[2].start;
		}
	}

	const borderWidthStringValues = {
		blockStart:
			blockStyleNumberValues.widthStart === undefined
				? "0px"
				: `${convertPhysicalPxToCssPx(
						blockStyleNumberValues.widthStart,
						ninePatchInfo.purposeResolution,
					)}px`,

		blockEnd:
			blockStyleNumberValues.widthEnd === undefined
				? "0px"
				: `${convertPhysicalPxToCssPx(
						blockStyleNumberValues.widthEnd,
						ninePatchInfo.purposeResolution,
					)}px`,

		inlineStart:
			inlineStyleNumberValues.widthStart === undefined
				? "0px"
				: `${convertPhysicalPxToCssPx(
						inlineStyleNumberValues.widthStart,
						ninePatchInfo.purposeResolution,
					)}px`,

		inlineEnd:
			inlineStyleNumberValues.widthEnd === undefined
				? "0px"
				: `${convertPhysicalPxToCssPx(
						inlineStyleNumberValues.widthEnd,
						ninePatchInfo.purposeResolution,
					)}px`,
	};

	const paintingStyles = [
		[
			`border-image:`,
			`url("${sliceUrl}")`,
			`${blockStyleNumberValues.sliceStart} ${inlineStyleNumberValues.sliceEnd} ${blockStyleNumberValues.sliceEnd} ${inlineStyleNumberValues.sliceStart} fill /`,
			`${borderWidthStringValues.blockStart} ${borderWidthStringValues.inlineEnd} ${borderWidthStringValues.blockEnd} ${borderWidthStringValues.inlineStart} /`,
			`0`,
			`stretch`,
		].join(" "),
	];

	const scss = [
		"$generator: borderImage;",
		"",
		"@mixin layoutStyles {",
		...layoutStyles,
		"}",
		"",
		"@mixin paintingStyles {",
		...paintingStyles,
		"}",
		"",
	].join("\n");

	const slices = await sliceNinePatchImage(buffer, { cropOnly: true });

	return { scss, slices };
}
