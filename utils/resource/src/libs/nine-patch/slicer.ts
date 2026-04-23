import sharp from "sharp";
import { getSliceFileName } from "./generator/utils.ts";
import {
	parseNinePatchImage,
	type ParseNinePatchImageResult,
	type StretchableSegment,
} from "./parser.ts";
import type { NinePatchConfig } from "./types.ts";

export interface NinePatchSlice {
	buffer: Buffer;
	xIndex: number;
	yIndex: number;
	x?: StretchableSegment;
	y?: StretchableSegment;
	name: string;
}

export async function sliceNinePatchImage(
	buffer: Buffer<ArrayBufferLike>,
	ninePatchInfo: ParseNinePatchImageResult,
	sliceOptions?: {
		cropOnly?: boolean;
	},
): Promise<NinePatchSlice[]> {
	const { width, height, stretchableX, stretchableY } = ninePatchInfo;

	const croppedBuffer = await sharp(buffer).extract({ left: 1, top: 1, width, height }).toBuffer();

	if (sliceOptions?.cropOnly) {
		return [
			{
				buffer: croppedBuffer,
				xIndex: 0,
				yIndex: 0,
				name: getSliceFileName(0, 0),
			},
		];
	}

	return Promise.all(
		stretchableY.flatMap((yRange, yIdx) =>
			stretchableX.map(async (xRange, xIdx) => {
				// TODO: handle stretchable color for this block
				// xRange[2] and yRange[2] indicate whether this axis is "black" (stretchable) or "transparent" (fixed)

				const sliceBuffer = await sharp(croppedBuffer)
					.extract({
						left: xRange.start,
						top: yRange.start,
						width: xRange.end - xRange.start,
						height: yRange.end - yRange.start,
					})
					.png()
					.toBuffer();

				return {
					buffer: sliceBuffer,
					xIndex: xIdx,
					yIndex: yIdx,
					x: xRange,
					y: yRange,
					name: getSliceFileName(xIdx, yIdx),
				};
			}),
		),
	);
}
