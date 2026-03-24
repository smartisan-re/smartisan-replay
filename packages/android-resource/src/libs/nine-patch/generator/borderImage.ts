import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import type { NinePatchCssFragments } from "../types.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateBorderImageComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
	sliceUrlPrefix = "",
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	if (stretchableX.length > 3 || stretchableY.length > 3) {
		throw Error("");
	} else if (
		(stretchableX.length === 3 && stretchableX[0]?.stretchable) ||
		(stretchableY.length === 3 && stretchableY[0]?.stretchable)
	) {
		throw new Error("this image should processed by grid component");
	}

	const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(0, 0)}`;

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
	].join("\n");

	const inlineStyles: {
		sliceStart?: string;
		sliceEnd?: string;
		widthStart?: string;
		widthEnd?: string;
	} = {};

	const blockStyles: {
		sliceStart?: string;
		sliceEnd?: string;
		widthStart?: string;
		widthEnd?: string;
	} = {};

	for (const direction of ["inline", "block"] as const) {
		const directionStyles = direction === "inline" ? inlineStyles : blockStyles;
		const stretchableAxis = direction === "inline" ? stretchableX : stretchableY;

		if (stretchableAxis.length === 1) {
			if (!stretchableAxis[0]) throw Error("");

			directionStyles.sliceStart = stretchableAxis[0].stretchable
				? "0"
				: `${stretchableAxis[0].end - stretchableAxis[0].start}`;
			directionStyles.widthStart = stretchableAxis[0].stretchable
				? "0px"
				: `${stretchableAxis[0].end - stretchableAxis[0].start}px`;
			directionStyles.sliceEnd = "0";
			directionStyles.widthEnd = "0px";
		} else if (stretchableAxis.length === 2) {
			if (!stretchableAxis[0] || !stretchableAxis[1]) throw Error("");

			directionStyles.sliceStart = stretchableAxis[0].stretchable
				? "0"
				: `${stretchableAxis[0].end - stretchableAxis[0].start}`;
			directionStyles.widthStart = stretchableAxis[0].stretchable
				? "0px"
				: `${stretchableAxis[0].end - stretchableAxis[0].start}px`;
			directionStyles.sliceEnd = stretchableAxis[1].stretchable
				? "0"
				: `${stretchableAxis[1].end - stretchableAxis[1].start}`;
			directionStyles.widthEnd = stretchableAxis[1].stretchable
				? "0px"
				: `${stretchableAxis[1].end - stretchableAxis[1].start}px`;
		} else if (stretchableAxis.length === 3) {
			if (!stretchableAxis[0] || !stretchableAxis[1] || !stretchableAxis[2]) throw Error("");

			directionStyles.sliceStart = `${stretchableAxis[0].end - stretchableAxis[0].start}`;
			directionStyles.widthStart = `${stretchableAxis[0].end - stretchableAxis[0].start}px`;
			directionStyles.sliceEnd = `${stretchableAxis[2].end - stretchableAxis[2].start}`;
			directionStyles.widthEnd = `${stretchableAxis[2].end - stretchableAxis[2].start}px`;
		}
	}

	const imageStyles = [
		`border-image:`,
		`url("${sliceUrl}")`,
		`${blockStyles.sliceStart} ${inlineStyles.sliceEnd} ${blockStyles.sliceEnd} ${inlineStyles.sliceStart} fill /`,
		`${blockStyles.widthStart} ${inlineStyles.widthEnd} ${blockStyles.widthEnd} ${inlineStyles.widthStart} /`,
		`0`,
		`stretch`,
	].join(" ");

	const css = [`.root {`, `  ${layoutStyles}`, `  ${imageStyles}`, `}`, ``].join("\n");

	const tsx = [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		`import clsx from "clsx";`,
		``,
		`export default function ${name}({class: propClass, ...props}: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={clsx(classes.root, propClass)} {...props} />`,
		`  );`,
		`}`,
		``,
	].join("\n");

	const slices = await sliceNinePatchImage(buffer, { cropOnly: true });

	const cssFragments: NinePatchCssFragments = {
		type: "single",
		root: {
			allStyles: `${layoutStyles}\n${imageStyles}`,
			imageStyles,
			layoutStyles,
		},
	};

	return { css, tsx, slices, cssFragments };
}
