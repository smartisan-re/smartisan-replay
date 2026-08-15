import { GENERATED_SCSS_COMMENT, SCSS_UTILS_IMPORT_PATH } from "../../../utils/consts.ts";
import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import { generateDrawableVariables } from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateFlexComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	buffer: Buffer<ArrayBufferLike>,
): Promise<{ scss: string; slices: { name: string; buffer: Buffer }[] }> {
	const { width, height, stretchableX, stretchableY } = ninePatchInfo;

	let flexibleStretchableAxis: StretchableSegment[] | undefined;
	let flexibleAxis: "row" | "column" | undefined;
	if (stretchableX.length > 1 && stretchableY.length === 1) {
		flexibleAxis = "row";
		flexibleStretchableAxis = stretchableX;
	} else if (stretchableX.length === 1 && stretchableY.length > 1) {
		flexibleAxis = "column";
		flexibleStretchableAxis = stretchableY;
	} else {
		throw Error("");
	}

	const flexibleAxisMinSize = flexibleStretchableAxis.reduce(
		(acc, segment) => acc + (segment.stretchable ? 0 : segment.end - segment.start),
		0,
	);

	const metaVariables = [
		`$min-${flexibleAxis === "row" ? "inline-size" : "block-size"}: ${convertPhysicalPxToCssPx(flexibleAxisMinSize, ninePatchInfo.purposeResolution)};`,
		`$${flexibleAxis === "row" ? "block-size" : "inline-size"}: ${convertPhysicalPxToCssPx(flexibleAxis === "row" ? height : width, ninePatchInfo.purposeResolution)};`,
		...generateDrawableVariables(ninePatchInfo),
	];

	const layoutStyles = [
		...(flexibleAxis === "row"
			? [`min-inline-size: dp($min-inline-size);`, `block-size: dp($block-size);`]
			: [`min-block-size: dp($min-block-size);`, `inline-size: dp($inline-size);`]),
		`padding-inline: dp($padding-inline-start) dp($padding-inline-end);`,
		`padding-block: dp($padding-block-start) dp($padding-block-end);`,
	];

	const paintingStyles = [
		`display: flex;`,
		`flex-direction: ${flexibleAxis};`,
		...flexibleStretchableAxis.flatMap((segment, index) => {
			const sliceUrl = `./${getSliceFileName(index, 0)}`;
			return [
				``,
				`& > div:nth-child(${index + 1}) {`,
				`  flex: ${segment.stretchable ? `${segment.end - segment.start} 1` : "0 0"} dp(${convertPhysicalPxToCssPx(segment.end - segment.start, ninePatchInfo.purposeResolution)});`,
				// FIXME: 在竖向的flex下可能有问题
				`  background: center / 100% dp(${convertPhysicalPxToCssPx(height, ninePatchInfo.purposeResolution)}) no-repeat url("${sliceUrl}");`,
				`}`,
			];
		}),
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
