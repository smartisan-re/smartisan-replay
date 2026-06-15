import sharp from "sharp";
import type { ParseImageResult } from "./types.ts";

export async function parseImage(buffer: Buffer<ArrayBufferLike>): Promise<ParseImageResult> {
	const { data, info } = await sharp(buffer)
		.raw()
		.ensureAlpha()
		.toBuffer({ resolveWithObject: true });

	const { width, height } = info;

	return {
		width,
		height,
	};
}
