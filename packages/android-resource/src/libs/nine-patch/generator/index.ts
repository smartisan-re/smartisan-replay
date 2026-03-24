import { parseNinePatchImage } from "../parser.ts";
import type { NinePatchConfig } from "../types.ts";
import generateBackgroundImageComponent from "./backgroundImage.ts";
import generateBorderImageComponent from "./borderImage.ts";
import generateFlexComponent from "./flex.ts";
import generateGridComponent from "./grid.ts";

export async function generateNinePatchComponent(
	buffer: Buffer<ArrayBufferLike>,
	name: string,
	options?: NinePatchConfig,
	sliceUrlPrefix = "",
) {
	const ninePatchInfo = await parseNinePatchImage(buffer, options);

	const stretchableXSegmentCount = ninePatchInfo.stretchableX.length;
	const stretchableYSegmentCount = ninePatchInfo.stretchableY.length;

	if (stretchableXSegmentCount === 1 && stretchableYSegmentCount === 1) {
		return generateBackgroundImageComponent(ninePatchInfo, name, buffer, sliceUrlPrefix);
	} else if (stretchableXSegmentCount <= 3 && stretchableYSegmentCount <= 3) {
		return generateBorderImageComponent(ninePatchInfo, name, buffer, sliceUrlPrefix);
	} else if (stretchableXSegmentCount === 1 && stretchableYSegmentCount > 3) {
		return generateFlexComponent(ninePatchInfo, name, buffer, sliceUrlPrefix);
	} else if (stretchableXSegmentCount > 3 && stretchableYSegmentCount === 1) {
		return generateFlexComponent(ninePatchInfo, name, buffer, sliceUrlPrefix);
	} else {
		return generateGridComponent(ninePatchInfo, name, buffer, sliceUrlPrefix);
	}
}
