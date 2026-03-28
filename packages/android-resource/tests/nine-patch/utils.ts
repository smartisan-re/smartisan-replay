import type { CreateChannels, OverlayOptions } from "sharp";
import sharp from "sharp";

const AREA_LINE_COLOR = "black";
const STRETCHABLE_COLOR = "rgba(0, 255, 0, 0.25)";
const DRAWABLE_COLOR = "rgba(255, 0, 255, 0.25)";
const BACKGROUND_COLOR = "white";

export async function createNinePatchImage(
	width: number,
	height: number,
	xStretchables: [number, number][],
	yStretchables: [number, number][],
	xDrawables: [number, number][],
	yDrawables: [number, number][],
) {
	const overlays: OverlayOptions[] = [
		{
			input: {
				create: {
					width: width,
					height: height,
					channels: 4,
					background: BACKGROUND_COLOR,
				},
			},
			left: 1,
			top: 1,
		},

		...xStretchables.flatMap(([start, end]) => [
			{
				input: {
					create: {
						width: end - start,
						height: 1,
						channels: 4 as const,
						background: AREA_LINE_COLOR,
					},
				},
				left: start + 1,
				top: 0,
			},
			{
				input: {
					create: {
						width: end - start,
						height: height,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: STRETCHABLE_COLOR,
					},
				},
				left: start + 1,
				top: 1,
			},
		]),

		...yStretchables.flatMap(([start, end]) => [
			{
				input: {
					create: {
						width: 1,
						height: end - start,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: AREA_LINE_COLOR,
					},
				},
				left: 0,
				top: start + 1,
			},
			{
				input: {
					create: {
						width: width,
						height: end - start,
						channels: 4 as const,
						background: STRETCHABLE_COLOR,
					},
				},
				left: 1,
				top: start + 1,
			},
		]),

		...xDrawables.flatMap(([start, end]) => [
			{
				input: {
					create: {
						width: end - start,
						height: 1,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: AREA_LINE_COLOR,
					},
				},
				left: start + 1,
				top: height + 1,
			},
			{
				input: {
					create: {
						width: end - start,
						height: height,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: DRAWABLE_COLOR,
					},
				},
				left: start + 1,
				top: 1,
			},
		]),

		...yDrawables.flatMap(([start, end]) => [
			{
				input: {
					create: {
						width: 1,
						height: end - start,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: AREA_LINE_COLOR,
					},
				},
				left: width + 1,
				top: start + 1,
			},
			{
				input: {
					create: {
						width: width,
						height: end - start,
						channels: 4 satisfies CreateChannels as CreateChannels,
						background: DRAWABLE_COLOR,
					},
				},
				left: 1,
				top: start + 1,
			},
		]),
	];

	const image = await sharp({
		create: {
			width: width + 2,
			height: height + 2,
			channels: 4,
			background: "transparent",
		},
	})
		.composite(overlays)
		.png()
		.toBuffer();

	return image;
}
