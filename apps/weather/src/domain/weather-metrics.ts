export function windDirectionLabel(degrees: number): string {
	const directions = ["北", "东北", "东", "东南", "南", "西南", "西", "西北"] as const;
	const normalized = ((degrees % 360) + 360) % 360;
	return directions[Math.round(normalized / 45) % directions.length]!;
}

export function beaufortLevel(kilometresPerHour: number): number {
	const upperBounds = [1, 6, 12, 20, 29, 39, 50, 62, 75, 89, 103, 118];
	const index = upperBounds.findIndex((upperBound) => kilometresPerHour < upperBound);
	return index === -1 ? 12 : index;
}

export function uvLevel(index: number | null): string {
	if (index === null) return "暂无数据";
	if (index <= 2) return "低";
	if (index <= 5) return "中等";
	if (index <= 7) return "高";
	if (index <= 10) return "很高";
	return "极高";
}
