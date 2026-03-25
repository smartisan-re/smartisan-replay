import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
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

	const paintingStyles = [`background: center / 100% 100% no-repeat url("./${sliceFileName}");`];

	const scss = [
		"$generator: backgroundImage;",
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
