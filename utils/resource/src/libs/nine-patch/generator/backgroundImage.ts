import { GENERATED_SCSS_COMMENT, SCSS_UTILS_IMPORT_PATH } from "../../../utils/consts.ts";
import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import { generateDrawableVariables } from "./drawable.ts";
import { convertPhysicalPxToCssPx, getSliceFileName } from "./utils.ts";

export default async function generateBackgroundImageComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	buffer: Buffer<ArrayBufferLike>,
): Promise<{ scss: string; slices: { name: string; buffer: Buffer }[] }> {
	const { stretchableX, stretchableY } = ninePatchInfo;

	if (!stretchableX[0] || !stretchableY[0]) throw Error("");
	const sliceFileName = getSliceFileName(0, 0);

	const minInlineSize = stretchableX[0].stretchable
		? undefined
		: stretchableX[0].end - stretchableX[0].start;
	const minBlockSize = stretchableY[0].stretchable
		? undefined
		: stretchableY[0].end - stretchableY[0].start;

	const metaVariables = [
		...(minInlineSize
			? [
					`$min-inline-size: dp(${convertPhysicalPxToCssPx(minInlineSize, ninePatchInfo.purposeResolution)});`,
				]
			: []),
		...(minBlockSize
			? [
					`$min-block-size: dp(${convertPhysicalPxToCssPx(minBlockSize, ninePatchInfo.purposeResolution)});`,
				]
			: []),
		...generateDrawableVariables(ninePatchInfo),

		`$background-image: url("./${sliceFileName}");`,
	];

	const layoutStyles = [
		...(minInlineSize ? [`min-inline-size: $min-inline-size;`] : []),
		...(minBlockSize ? [`min-block-size: $min-block-size;`] : []),
		`padding-inline: $padding-inline-start $padding-inline-end;`,
		`padding-block: $padding-block-start $padding-block-end;`,
	];

	const paintingStyles = [`background: center / 100% 100% no-repeat $background-image;`];

	const scss = [
		GENERATED_SCSS_COMMENT,
		"",
		`@use "${SCSS_UTILS_IMPORT_PATH}" as *;`,
		"",
		...metaVariables,
		"",
		"@mixin withBackgroundImage {",
		"@content($background-image);",
		"}",
		"",
		...(minInlineSize && minBlockSize
			? ["@mixin withMinSize {", "@content($min-inline-size, $min-block-size);", "}", ""]
			: []),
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

	const slices = await sliceNinePatchImage(buffer, ninePatchInfo, { cropOnly: true });

	return { scss, slices };
}
