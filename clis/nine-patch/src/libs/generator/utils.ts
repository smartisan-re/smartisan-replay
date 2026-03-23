export default function getSliceFileName(xIndex: number, yIndex: number): string {
	return `x${yIndex + 1}y${xIndex + 1}.png`;
}
