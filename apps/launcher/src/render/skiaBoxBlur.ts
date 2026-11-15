export interface SkiaBox3Parameters {
	readonly kernelSize: number;
	readonly finalKernelSize: number;
	readonly lowOffset: number;
	readonly highOffset: number;
}

const FIXED_POINT_SCALE = 1 << 24;
const FIXED_POINT_HALF = 1 << 23;

/**
 * Port of Skia `get_box3_params()` from `SkBlurImageFilter.cpp`.
 * Skia approximates one Gaussian axis with three integer box passes; even
 * kernels swap their asymmetric offsets for pass two and grow pass three by 1.
 * https://skia.googlesource.com/skia/+/d728f0c1a94fe926b59d8ebc9ae174019ccd3606/src/core/SkBlurImageFilter.cpp
 */
export function skiaBox3Parameters(sigma: number): SkiaBox3Parameters {
	if (!Number.isFinite(sigma) || sigma <= 0) {
		throw new RangeError("Skia box-blur sigma must be finite and positive");
	}
	const kernelSize = Math.max(1, Math.floor((sigma * 3 * Math.sqrt(2 * Math.PI)) / 4 + 0.5));
	if (kernelSize % 2 === 1) {
		const offset = (kernelSize - 1) / 2;
		return {
			kernelSize,
			finalKernelSize: kernelSize,
			lowOffset: offset,
			highOffset: offset,
		};
	}
	const highOffset = kernelSize / 2;
	return {
		kernelSize,
		finalKernelSize: kernelSize + 1,
		lowOffset: highOffset - 1,
		highOffset,
	};
}

function boxBlurPass(
	source: Uint8ClampedArray,
	target: Uint8ClampedArray,
	lineLength: number,
	lineCount: number,
	lineStride: number,
	pixelStride: number,
	lowOffset: number,
	highOffset: number,
	kernelSize: number,
) {
	const scale = Math.floor(FIXED_POINT_SCALE / kernelSize);
	for (let line = 0; line < lineCount; line++) {
		const base = line * lineStride;
		let sum = 0;
		for (let index = 0; index <= highOffset && index < lineLength; index++) {
			sum += source[base + index * pixelStride] ?? 0;
		}
		for (let position = 0; position < lineLength; position++) {
			const targetIndex = base + position * pixelStride;
			target[targetIndex] = Math.floor((sum * scale + FIXED_POINT_HALF) / FIXED_POINT_SCALE);
			const removeIndex = position - lowOffset;
			if (removeIndex >= 0) {
				sum -= source[base + removeIndex * pixelStride] ?? 0;
			}
			const addIndex = position + highOffset + 1;
			if (addIndex < lineLength) {
				sum += source[base + addIndex * pixelStride] ?? 0;
			}
		}
	}
}

/**
 * Applies the same six-pass (three horizontal, three vertical) A8 raster
 * approximation used by Skia's image blur. Pixels outside the fixed bitmap are
 * transparent and every pass uses Skia's 24-bit fixed-point rounding.
 */
export function skiaBlurAlpha(
	source: Uint8ClampedArray,
	width: number,
	height: number,
	sigma: number,
) {
	if (!Number.isInteger(width) || width <= 0 || !Number.isInteger(height) || height <= 0) {
		throw new RangeError("Skia box-blur dimensions must be positive integers");
	}
	if (source.length !== width * height) {
		throw new RangeError("Skia box-blur source size does not match its dimensions");
	}
	const { kernelSize, finalKernelSize, lowOffset, highOffset } = skiaBox3Parameters(sigma);
	const passes = [
		{ low: lowOffset, high: highOffset, size: kernelSize },
		{ low: highOffset, high: lowOffset, size: kernelSize },
		{ low: highOffset, high: highOffset, size: finalKernelSize },
	] as const;
	let input = new Uint8ClampedArray(source);
	let output = new Uint8ClampedArray(source.length);
	for (const pass of passes) {
		boxBlurPass(input, output, width, height, width, 1, pass.low, pass.high, pass.size);
		[input, output] = [output, input];
	}
	for (const pass of passes) {
		boxBlurPass(input, output, height, width, 1, width, pass.low, pass.high, pass.size);
		[input, output] = [output, input];
	}
	return input;
}
