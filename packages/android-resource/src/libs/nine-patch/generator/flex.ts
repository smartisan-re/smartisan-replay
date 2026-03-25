import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import type { NinePatchCssFragments } from "../types.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateFlexComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	buffer: Buffer<ArrayBufferLike>,
): Promise<{ scss: string; slices: { name: string; buffer: Buffer }[] }> {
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

	const drawableStyles = [
		`min-${flexibleAxis === "row" ? "inline-size" : "block-size"}: ${convertPhysicalPxToCssPx(flexibleAxisMinSize, ninePatchInfo.purposeResolution)}px;`,
		generateDrawableStyle(ninePatchInfo),
	];

	const paintingStyles = [
		`display: flex;`,
		`flex-direction: flex-${flexibleAxis};`,
		...flexibleStretchableAxis.flatMap((segment, index) => {
			const sliceUrl = `./${getSliceFileName(index, 0)}`;
			return [
				``,
				`& > div:nth-child(${index + 1}) {`,
				`  flex: ${segment.stretchable ? `${segment.end - segment.start} 1` : "0 0"} ${segment.end - segment.start}px;`,
				`  background: center / 100% 100% no-repeat url("${sliceUrl}");`,
				`}`,
			];
		}),
	];

	const scss = [
		"$generator: flex;",
		"",
		"@mixin layoutStyles {",
		...drawableStyles,
		"}",
		"",
		"@mixin paintingStyles {",
		...paintingStyles,
		"}",
		"",
	].join("\n");

	const slices = await sliceNinePatchImage(buffer);

	return { scss, slices };
}
