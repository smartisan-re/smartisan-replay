import fs from "fs/promises";
import path from "path";
import { parseNinePatchImage } from "../parser.ts";
import type { NinePatchConfig } from "../types.ts";
import generateBackgroundImageComponent from "./backgroundImage.ts";
import generateBorderImageComponent from "./borderImage.ts";
import generateFlexComponent from "./flex.ts";
import generateGridComponent from "./grid.ts";

export async function generateNinePatchComponent(
	filePath: string,
	outDir: string,
	options?: NinePatchConfig,
) {
	const buffer = await fs.readFile(filePath);
	const ninePatchInfo = await parseNinePatchImage(buffer, options);

	const stretchableXSegmentCount = ninePatchInfo.stretchableX.length;
	const stretchableYSegmentCount = ninePatchInfo.stretchableY.length;

	let result: { scss: string; slices: Array<{ name: string; buffer: Buffer }> };

	if (stretchableXSegmentCount === 1 && stretchableYSegmentCount === 1) {
		result = await generateBackgroundImageComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount <= 3 && stretchableYSegmentCount <= 3) {
		result = await generateBorderImageComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount === 1 && stretchableYSegmentCount > 3) {
		result = await generateFlexComponent(ninePatchInfo, buffer);
	} else if (stretchableXSegmentCount > 3 && stretchableYSegmentCount === 1) {
		result = await generateFlexComponent(ninePatchInfo, buffer);
	} else {
		result = await generateGridComponent(ninePatchInfo, buffer);
	}

	await fs.mkdir(outDir, { recursive: true });

	await Promise.all([
		fs.writeFile(path.join(outDir, "index.module.scss"), result.scss),
		...result.slices.map((slice) => fs.writeFile(path.join(outDir, slice.name), slice.buffer)),
	]);
}
