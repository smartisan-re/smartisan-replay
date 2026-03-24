import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import type { NinePatchCssFragments } from "../types.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateGridComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
	sliceUrlPrefix = "",
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	const minXWidth = stretchableX.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const minYHeight = stretchableY.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const drawableStyle = [
		`min-inline-size: ${convertPhysicalPxToCssPx(minXWidth, ninePatchInfo.purposeResolution)}px;`,
		`min-block-size: ${convertPhysicalPxToCssPx(minYHeight, ninePatchInfo.purposeResolution)}px;`,
		generateDrawableStyle(ninePatchInfo),
	].join("\n");
	const totalCells = stretchableX.length * stretchableY.length;

	const cellCssLines = stretchableY.flatMap((_, yIdx) =>
		stretchableX.flatMap((_, xIdx) => {
			const nth = yIdx * stretchableX.length + xIdx + 1;
			const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(xIdx, yIdx)}`;
			return [
				``,
				`& > div:nth-child(${nth}) {`,
				`  background: center / 100% 100% no-repeat url("${sliceUrl}");`,
				`}`,
			];
		}),
	);

	// TODO: refactor this
	const cellCssImageOnlyLines = stretchableY.flatMap((_, yIdx) =>
		stretchableX.flatMap((_, xIdx) => {
			const nth = yIdx * stretchableX.length + xIdx + 1;
			const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(xIdx, yIdx)}`;
			return [``, `& > div:nth-child(${nth}) {`, `  background-image: url("${sliceUrl}");`, `}`];
		}),
	);

	const backgroundStyleLines = [
		`position: absolute;`,
		`inset: 0;`,
		`display: grid;`,
		`grid-template-columns: ${stretchableX.map(segmentToGridTrack).join(" ")};`,
		`grid-template-rows: ${stretchableY.map(segmentToGridTrack).join(" ")};`,
		...cellCssLines,
	];

	const innerLayoutStyleLines = [`position: relative;`, drawableStyle];

	const css = [
		`.root {`,
		`  position: relative;`,
		``,
		`  .background {`,
		...backgroundStyleLines.map((l) => `    ${l}`),
		`  }`,
		``,
		`  .inner {`,
		...innerLayoutStyleLines.map((line) => `    ${line}`),
		`  }`,
		`}`,
	].join("\n");

	const tsx = [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		`import clsx from "clsx";`,
		``,
		`interface ${name}Props {`,
		`  rootProps?: JSX.HTMLAttributes<HTMLDivElement>;`,
		`  innerProps?: JSX.HTMLAttributes<HTMLDivElement>;`,
		`}`,
		``,
		`export default function ${name}({rootProps: {rootClass, ...rootProps}, innerProps: {innerClass, ...innerProps}}: ${name}Props) {`,
		`  return (`,
		`    <div class={clsx(classes.root, rootClass)} {...rootProps} />`,
		`      <div class={classes.background}>`,
		`        {Array.from({ length: ${totalCells} }).map((_, i) => (`,
		`          <div />`,
		`        ))}`,
		`      </div>`,
		`      <div class={clsx(classes.inner, innerClass)} {...innerProps} />`,
		`    </div>`,
		`  );`,
		`}`,
		``,
	].join("\n");

	const slices = await sliceNinePatchImage(buffer);

	const cssFragments: NinePatchCssFragments = {
		type: "multiple",
		root: { allStyles: `position: relative;` },
		background: {
			allStyles: backgroundStyleLines.join("\n"),
			imageStyles: cellCssImageOnlyLines.join("\n"),
		},
		inner: { layoutStyles: innerLayoutStyleLines.join("\n") },
	};

	return { css, tsx, slices, cssFragments };
}

function segmentToGridTrack(seg: StretchableSegment): string {
	const size = seg.end - seg.start;
	return seg.stretchable ? `${size}fr` : `${size}px`;
}
