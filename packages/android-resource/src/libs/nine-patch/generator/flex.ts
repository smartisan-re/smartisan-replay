import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import type { NinePatchCssFragments } from "../types.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateFlexComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
	sliceUrlPrefix = "",
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	let flexibleStretchableAxis: StretchableSegment[] | undefined;
	let flexibleAxis: "row" | "col" | undefined;
	if (stretchableX.length > 1 && stretchableY.length === 1) {
		flexibleAxis = "row";
		flexibleStretchableAxis = stretchableX;
	} else if (stretchableX.length === 1 && stretchableY.length > 1) {
		flexibleAxis = "col";
		flexibleStretchableAxis = stretchableY;
	} else {
		throw Error("");
	}

	const flexibleAxisMinSize = flexibleStretchableAxis.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const drawableStyle = [
		`min-${flexibleAxis === "row" ? "inline-size" : "block-size"}: ${convertPhysicalPxToCssPx(flexibleAxisMinSize, ninePatchInfo.purposeResolution)}px;`,
		generateDrawableStyle(ninePatchInfo),
	].join("\n");
	const cellCount = flexibleStretchableAxis.length;

	const cellCssLines = flexibleStretchableAxis.flatMap((segment, index) => {
		const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(index, 0)}`;
		return [
			``,
			`& > div:nth-child(${index + 1}) {`,
			`  flex: ${segment.stretchable ? `${segment.end - segment.start} 1` : "0 0"} ${segment.end - segment.start}px;`,
			`  background: center / 100% 100% no-repeat url("${sliceUrl}");`,
			`}`,
		];
	});

	// TODO: refactor this
	const cellCssImageOnlyLines = flexibleStretchableAxis.flatMap((_, index) => {
		const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(index, 0)}`;
		return [
			``,
			`& > div:nth-child(${index + 1}) {`,
			`  background-image: url("${sliceUrl}");`,
			`}`,
		];
	});

	const backgroundAllStyleLines = [
		`position: absolute;`,
		`inset: 0;`,
		`display: flex;`,
		`flex-direction: flex-${flexibleAxis};`,
		...cellCssLines,
	];

	const innerLayoutStyleLines = [`position: relative;`, drawableStyle];

	const css = [
		`.root {`,
		`  position: relative;`,
		``,
		`  .background {`,
		...backgroundAllStyleLines.map((line) => `    ${line}`),
		`  }`,
		``,
		`  .inner {`,
		...innerLayoutStyleLines.map((line) => `    ${line}`),
		`  }`,
		``,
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
		`        {Array.from({ length: ${cellCount} }).map((_, i) => (`,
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
			allStyles: backgroundAllStyleLines.join("\n"),
			imageStyles: cellCssImageOnlyLines.join("\n"),
		},
		inner: { layoutStyles: innerLayoutStyleLines.join("\n") },
	};

	return { css, tsx, slices, cssFragments };
}
