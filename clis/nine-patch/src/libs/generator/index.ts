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
) {
	const { stretchableX, stretchableY } = await parseNinePatchImage(buffer, options);

	const xLen = stretchableX.length;
	const yLen = stretchableY.length;

	if (xLen === 1 && yLen === 1) {
		return generateBackgroundImageComponent(stretchableX, stretchableY, name, buffer);
	} else if (xLen <= 3 && yLen <= 3) {
		return generateBorderImageComponent(stretchableX, stretchableY, name, buffer);
	} else if (xLen === 1 && yLen > 3) {
		return generateFlexComponent(stretchableX, stretchableY, name, buffer);
	} else if (xLen > 3 && yLen === 1) {
		return generateFlexComponent(stretchableX, stretchableY, name, buffer);
	} else {
		return generateGridComponent(stretchableX, stretchableY, name, buffer);
	}
}
