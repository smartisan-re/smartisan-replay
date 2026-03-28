import { parseNinePatchImage } from "../parser.ts";
import type { NinePatchConfig } from "../types.ts";
import generateBackgroundImageComponent from "./backgroundImage.ts";
import generateBorderImageComponent from "./borderImage.ts";
import generateFlexComponent from "./flex.ts";
import generateGridComponent from "./grid.ts";

export async function generateNinePatchComponent(
	buffer: Buffer,
	options?: NinePatchConfig,
): Promise<{ scss: string; slices: Array<{ name: string; buffer: Buffer }> }> {
	const ninePatchInfo = await parseNinePatchImage(buffer, options);

	const stretchableXSegmentCount = ninePatchInfo.stretchableX.length;
	const stretchableYSegmentCount = ninePatchInfo.stretchableY.length;

	if (stretchableXSegmentCount === 1 && stretchableYSegmentCount === 1) {
		return generateBackgroundImageComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount <= 3 && stretchableYSegmentCount <= 3) {
		return generateBorderImageComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount === 1 && stretchableYSegmentCount > 3) {
		return generateFlexComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount > 3 && stretchableYSegmentCount === 1) {
		return generateFlexComponent(ninePatchInfo, buffer);
	} else {
		return generateGridComponent(ninePatchInfo, buffer);
	}
}
