export const ORIGINAL_TOUCH_SLOP = 24;
export const ORIGINAL_HORIZONTAL_DOMINANCE = 0.8;
export const ORIGINAL_FLING_VELOCITY = 1000;

const MAX_VELOCITY_SAMPLES = 20;
const MAX_VELOCITY_AGE_MS = 800;
const MIN_VELOCITY_SAMPLE_DELTA_MS = 1;
const VELOCITY_WEIGHT_BASE = 500;
const VELOCITY_WEIGHT_EXPONENT = 1.2999999523162842;
const OVERSCROLL_SAMPLE_COUNT = 1000;
const OVERSCROLL_DECAY_BASE = 400;

export interface PagerPointerSample {
	x: number;
	time: number;
}

export interface PagerMotionSample {
	pageOffset: number;
	rawOffset: number;
	pointerSamples: PagerPointerSample[];
	velocity: number;
}

export interface PagerPoint {
	x: number;
	y: number;
}

const overscrollTables = new Map<number, readonly number[]>();

function overscrollTable(stride: number): readonly number[] {
	const normalizedStride = Math.max(1, stride);
	const cached = overscrollTables.get(normalizedStride);
	if (cached) return cached;

	const step = Math.max(1, Math.trunc(normalizedStride / 20));
	const table: number[] = [];
	let visibleDistance = 0;
	for (let index = 0; index < OVERSCROLL_SAMPLE_COUNT; index++) {
		visibleDistance += step / Math.pow(OVERSCROLL_DECAY_BASE, visibleDistance / normalizedStride);
		table.push(visibleDistance);
	}
	overscrollTables.set(normalizedStride, table);
	return table;
}

function resistedOverscroll(distance: number, stride: number): number {
	if (distance <= 0) return 0;
	const normalizedStride = Math.max(1, stride);
	const step = Math.max(1, Math.trunc(normalizedStride / 20));
	const table = overscrollTable(normalizedStride);
	const tablePosition = distance / step;
	const index = Math.trunc(tablePosition);
	const fraction = tablePosition - index;
	let result: number;

	if (index < table.length) {
		const previous = index === 0 ? 0 : table[index - 1]!;
		result = previous * (1 - fraction) + table[index]! * fraction;
	} else {
		const lastIndex = table.length - 1;
		const last = table[lastIndex]!;
		const previous = table[lastIndex - 1]!;
		result = last + (last - previous) * (tablePosition - lastIndex);
	}

	return Math.min(normalizedStride, result);
}

export function appendPagerSample(
	samples: readonly PagerPointerSample[],
	sample: PagerPointerSample,
): PagerPointerSample[] {
	const next = [...samples, sample];
	return next.length <= MAX_VELOCITY_SAMPLES ? next : next.slice(-MAX_VELOCITY_SAMPLES);
}

export function originalHorizontalVelocity(samples: readonly PagerPointerSample[]): number {
	const latest = samples.at(-1);
	if (!latest || samples.length < 2) return 0;

	let weightedVelocity = 0;
	let totalWeight = 0;
	for (let index = 1; index < samples.length; index++) {
		const previous = samples[index - 1]!;
		const current = samples[index]!;
		const age = latest.time - current.time;
		if (age < 0 || age > MAX_VELOCITY_AGE_MS) continue;

		const elapsed = current.time - previous.time;
		if (elapsed <= MIN_VELOCITY_SAMPLE_DELTA_MS) continue;
		const weight = VELOCITY_WEIGHT_BASE - Math.pow(age, VELOCITY_WEIGHT_EXPONENT);
		if (weight <= 1) continue;

		totalWeight += weight;
		weightedVelocity += ((current.x - previous.x) / elapsed) * weight;
	}

	return totalWeight > 0 ? (weightedVelocity * 1000) / totalWeight : 0;
}

export function advanceOriginalPager(
	rawOffset: number,
	samples: readonly PagerPointerSample[],
	sample: PagerPointerSample,
	dragging: boolean,
	pageCount: number,
	stride: number,
): PagerMotionSample {
	const previous = samples.at(-1);
	const pointerSamples = appendPagerSample(samples, sample);
	const nextRawOffset = dragging && previous ? rawOffset + sample.x - previous.x : rawOffset;
	return {
		pageOffset: dragging
			? applyOriginalEdgeResistance(nextRawOffset, pageCount, stride)
			: rawOffset,
		rawOffset: nextRawOffset,
		pointerSamples,
		velocity: originalHorizontalVelocity(pointerSamples),
	};
}

export function applyOriginalEdgeResistance(
	offset: number,
	pageCount: number,
	stride: number,
	leftScreenEnabled = false,
): number {
	const minimum = -(Math.max(1, pageCount) - 1) * stride;
	if (offset > 0) return leftScreenEnabled ? 0 : resistedOverscroll(offset, stride);
	if (offset < minimum) return minimum - resistedOverscroll(minimum - offset, stride);
	return offset;
}

export function resolveOriginalTargetPage(
	currentOffset: number,
	velocity: number,
	pageCount: number,
	stride: number,
	pageStep = 1,
	cancelled = false,
): number {
	const position = -currentOffset / stride;
	let target: number;
	if (!cancelled && velocity > ORIGINAL_FLING_VELOCITY) {
		target = Math.ceil(position - pageStep);
	} else if (!cancelled && velocity < -ORIGINAL_FLING_VELOCITY) {
		target = Math.floor(position + pageStep);
	} else {
		target = Math.round(position);
	}
	return Math.max(0, Math.min(Math.max(1, pageCount) - 1, target));
}

export function isOriginalHorizontalGesture(start: PagerPoint, current: PagerPoint): boolean {
	const deltaX = Math.abs(current.x - start.x);
	const deltaY = Math.abs(current.y - start.y);
	return deltaX > ORIGINAL_TOUCH_SLOP && deltaX > deltaY * ORIGINAL_HORIZONTAL_DOMINANCE;
}
