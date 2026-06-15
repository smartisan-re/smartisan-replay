export function convertPhysicalPxToDp(physicalPx: number, purposeResolution: number): number {
	return (physicalPx * 160) / purposeResolution;
}
