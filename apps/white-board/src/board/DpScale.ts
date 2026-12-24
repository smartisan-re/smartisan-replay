export const DP_MEASURE_SIZE = 100;

interface DpMeasureElement {
	getBoundingClientRect(): Pick<DOMRect, "width">;
}

export function normalizeCssPixelsPerDp(value: number) {
	return Number.isFinite(value) && value > 0 ? value : 1;
}

export function measureCssPixelsPerDp(element: DpMeasureElement | null | undefined) {
	if (!element) return 1;
	return normalizeCssPixelsPerDp(element.getBoundingClientRect().width / DP_MEASURE_SIZE);
}
