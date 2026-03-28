import type { DrawableSegment } from "../parser.ts";

export function getSliceFileName(xIndex: number, yIndex: number): string {
	return `x${yIndex + 1}y${xIndex + 1}.png`;
}

export function getMergedDrawableArea(
	drawableAxisSegments: DrawableSegment[],
): DrawableSegment | null {
	let start: number | undefined;
	let end: number | undefined;

	for (const segment of drawableAxisSegments) {
		if (segment.drawable) {
			if (start === undefined) {
				start = segment.start;
			}
			end = segment.end;
		}
	}

	if (start === undefined && end === undefined) {
		return null;
	} else if (start === undefined || end === undefined) {
		throw Error("Drawable areas are not valid.");
	} else {
		return { start, end, drawable: true };
	}
}

export function convertPhysicalPxToCssPx(physicalPx: number, purposeResolution: number): number {
	return (physicalPx * 160) / purposeResolution;
}
