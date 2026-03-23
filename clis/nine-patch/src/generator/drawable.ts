import type { ParseNinePatchImageResult } from "../parser.ts";
import { getMergedDrawableArea } from "./utils.ts";

export default function generateDrawableStyle({
	width,
	height,
	stretchableX,
	stretchableY,
	drawableX,
	drawableY,
}: ParseNinePatchImageResult): string {
	const mergedDrawableX = getMergedDrawableArea(
		drawableX.length === 1 && drawableX[0]!.drawable === false
			? stretchableX.map((segment) => ({ ...segment, drawable: segment.stretchable }))
			: drawableX,
	);
	const mergedDrawableY = getMergedDrawableArea(
		drawableY.length === 1 && drawableY[0]!.drawable === false
			? stretchableY.map((segment) => ({ ...segment, drawable: segment.stretchable }))
			: drawableY,
	);

	const paddingBlockStart = mergedDrawableY ? mergedDrawableY.start : 0;
	const paddingBlockEnd = mergedDrawableY ? height - mergedDrawableY.end : 0;
	const paddingInlineStart = mergedDrawableX ? mergedDrawableX.start : 0;
	const paddingInlineEnd = mergedDrawableX ? width - mergedDrawableX.end : 0;

	return `padding: ${paddingBlockStart}px ${paddingInlineEnd}px ${paddingBlockEnd}px ${paddingInlineStart}px;`;
}
