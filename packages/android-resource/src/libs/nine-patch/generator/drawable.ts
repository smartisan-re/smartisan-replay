import type { ParseNinePatchImageResult } from "../parser.ts";
import { getMergedDrawableArea } from "./utils.ts";

export default function generateDrawableStyle({
	width,
	height,
	stretchableX,
	stretchableY,
	drawableX,
	drawableY,
	purposeResolution,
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

	const physicalPaddingBlockStart = mergedDrawableY ? mergedDrawableY.start : 0;
	const physicalPaddingBlockEnd = mergedDrawableY ? height - mergedDrawableY.end : 0;
	const physicalPaddingInlineStart = mergedDrawableX ? mergedDrawableX.start : 0;
	const physicalPaddingInlineEnd = mergedDrawableX ? width - mergedDrawableX.end : 0;

	const cssPaddingBlockStart = purposeResolution
		? convertPhysicalPxToCssPx(physicalPaddingBlockStart, purposeResolution)
		: physicalPaddingBlockStart;
	const cssPaddingBlockEnd = purposeResolution
		? convertPhysicalPxToCssPx(physicalPaddingBlockEnd, purposeResolution)
		: physicalPaddingBlockEnd;
	const cssPaddingInlineStart = purposeResolution
		? convertPhysicalPxToCssPx(physicalPaddingInlineStart, purposeResolution)
		: physicalPaddingInlineStart;
	const cssPaddingInlineEnd = purposeResolution
		? convertPhysicalPxToCssPx(physicalPaddingInlineEnd, purposeResolution)
		: physicalPaddingInlineEnd;

	return `padding: ${cssPaddingBlockStart}px ${cssPaddingInlineEnd}px ${cssPaddingBlockEnd}px ${cssPaddingInlineStart}px;`;
}

function convertPhysicalPxToCssPx(physicalPx: number, purposeResolution: number): number {
	return (physicalPx * 160) / purposeResolution;
}
