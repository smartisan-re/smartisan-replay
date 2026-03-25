import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateGridComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	buffer: Buffer<ArrayBufferLike>,
): Promise<{ scss: string; slices: { name: string; buffer: Buffer }[] }> {
	const { stretchableX, stretchableY } = ninePatchInfo;

	const minXWidth = stretchableX.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const minYHeight = stretchableY.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const drawableStyles = [
		`min-inline-size: ${convertPhysicalPxToCssPx(minXWidth, ninePatchInfo.purposeResolution)}px;`,
		`min-block-size: ${convertPhysicalPxToCssPx(minYHeight, ninePatchInfo.purposeResolution)}px;`,
		generateDrawableStyle(ninePatchInfo),
	];

	const paintingStyles = [
		`display: grid;`,
		`grid-template-columns: ${stretchableX.map(segmentToGridTrack).join(" ")};`,
		`grid-template-rows: ${stretchableY.map(segmentToGridTrack).join(" ")};`,
		...stretchableY.flatMap((_, yIdx) =>
			stretchableX.flatMap((_, xIdx) => {
				const nth = yIdx * stretchableX.length + xIdx + 1;
				const sliceUrl = `./${getSliceFileName(xIdx, yIdx)}`;
				return [
					``,
					`& > div:nth-child(${nth}) {`,
					`  background: center / 100% 100% no-repeat url("${sliceUrl}");`,
					`}`,
				];
			}),
		),
	];

	const scss = [
		"$generator: grid;",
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

function segmentToGridTrack(seg: StretchableSegment): string {
	const size = seg.end - seg.start;
	return seg.stretchable ? `${size}fr` : `${size}px`;
}
