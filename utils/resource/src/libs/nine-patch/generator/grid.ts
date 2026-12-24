import { GENERATED_SCSS_COMMENT, SCSS_UTILS_IMPORT_PATH } from "../../../utils/consts.ts";
import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import { generateDrawableVariables } from "./drawable.ts";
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

	const metaVariables = [
		`$min-inline-size: ${convertPhysicalPxToCssPx(minXWidth, ninePatchInfo.purposeResolution)};`,
		`$min-block-size: ${convertPhysicalPxToCssPx(minYHeight, ninePatchInfo.purposeResolution)};`,
		...generateDrawableVariables(ninePatchInfo),
	];

	const layoutStyles = [
		`min-inline-size: dp($min-inline-size);`,
		`min-block-size: dp($min-block-size);`,
		`padding-inline: dp($padding-inline-start) dp($padding-inline-end);`,
		`padding-block: dp($padding-block-start) dp($padding-block-end);`,
	];

	const paintingStyles = [
		`display: grid;`,
		`grid-template-columns: ${stretchableX.map((segment) => segmentToGridTrack(segment, ninePatchInfo.purposeResolution)).join(" ")};`,
		`grid-template-rows: ${stretchableY.map((segment) => segmentToGridTrack(segment, ninePatchInfo.purposeResolution)).join(" ")};`,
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

	const slices = await sliceNinePatchImage(buffer, ninePatchInfo);

	const scss = [
		GENERATED_SCSS_COMMENT,
		"",
		`@use "${SCSS_UTILS_IMPORT_PATH}" as *;`,
		"",
		`$paintingBoxCount: ${slices.length};`,
		"",
		...metaVariables,
		"",
		"@mixin withMinSize {",
		"@content($min-inline-size, $min-block-size);",
		"}",
		"",
		"@mixin withPadding {",
		"@content($padding-inline-start, $padding-inline-end, $padding-block-start, $padding-block-end);",
		"}",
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

	return { scss, slices };
}

function segmentToGridTrack(
	seg: StretchableSegment,
	purposeResolution: ParseNinePatchImageResult["purposeResolution"],
): string {
	const size = seg.end - seg.start;
	if (seg.stretchable) {
		// 弹性系数需要大于1才能保证剩余空间被完全分配，所以弹性系数不应该经过像素密度的转换
		return `${size}fr`;
	} else {
		const scaledSize = convertPhysicalPxToCssPx(size, purposeResolution);
		return `dp(${scaledSize})`;
	}
}
