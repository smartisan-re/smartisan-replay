import type { SvgMagnifierOptics } from "./parameters.ts";

// Concave surface, slope filtering and refraction from @liquid-dom/core 0.1.1:
// packages/core/src/shaders.ts and renderer/adaptive-blur.ts.
// Keep slopes and coverage in floating point until the final SVG map encoding.
export const SVG_SAMPLING_PADDING = 24;

export function svgSamplingExtent(diameter: number) {
	return diameter + SVG_SAMPLING_PADDING * 2;
}

const MAP_SIZE = 512;
const PAIR_OFFSETS = [1.4584295, 3.4039848, 5.3518057];
const PAIR_WEIGHTS = [0.23933733, 0.1394403, 0.052710965];

function downsample(source: Float32Array, size: number) {
	const nextSize = size / 2;
	const result = new Float32Array(nextSize * nextSize * 3);
	for (let y = 0; y < nextSize; y++) {
		for (let x = 0; x < nextSize; x++) {
			const from = (y * 2 * size + x * 2) * 3;
			const to = (y * nextSize + x) * 3;
			for (let channel = 0; channel < 3; channel++) {
				result[to + channel] =
					(source[from + channel]! +
						source[from + 3 + channel]! +
						source[from + size * 3 + channel]! +
						source[from + (size + 1) * 3 + channel]!) /
					4;
			}
		}
	}
	return result;
}

function upsample(source: Float32Array, size: number) {
	const nextSize = size * 2;
	const result = new Float32Array(nextSize * nextSize * 3);
	for (let y = 0; y < nextSize; y++) {
		const sy = Math.max(0, Math.min(size - 1, (y + 0.5) / 2 - 0.5));
		const y0 = Math.floor(sy);
		const y1 = Math.min(size - 1, y0 + 1);
		const fy = sy - y0;
		for (let x = 0; x < nextSize; x++) {
			const sx = Math.max(0, Math.min(size - 1, (x + 0.5) / 2 - 0.5));
			const x0 = Math.floor(sx);
			const x1 = Math.min(size - 1, x0 + 1);
			const fx = sx - x0;
			for (let c = 0; c < 3; c++) {
				const top =
					source[(y0 * size + x0) * 3 + c]! * (1 - fx) + source[(y0 * size + x1) * 3 + c]! * fx;
				const bottom =
					source[(y1 * size + x0) * 3 + c]! * (1 - fx) + source[(y1 * size + x1) * 3 + c]! * fx;
				result[(y * nextSize + x) * 3 + c] = top * (1 - fy) + bottom * fy;
			}
		}
	}
	return result;
}

function blurAxis(source: Float32Array, size: number, radius: number, vertical: boolean) {
	const result = new Float32Array(source.length);
	const stride = vertical ? size * 3 : 3;
	for (let y = 0; y < size; y++) {
		for (let x = 0; x < size; x++) {
			const index = (y * size + x) * 3;
			const position = vertical ? y : x;
			for (let c = 0; c < 3; c++) result[index + c] = source[index + c]! * 0.13702282;
			for (let tap = 0; tap < 3; tap++) {
				const offset = (PAIR_OFFSETS[tap]! * radius) / 6;
				for (const sign of [-1, 1]) {
					const coordinate = Math.max(0, Math.min(size - 1, position + sign * offset));
					const low = Math.floor(coordinate);
					const high = Math.min(size - 1, low + 1);
					const fraction = coordinate - low;
					for (let c = 0; c < 3; c++) {
						result[index + c] =
							result[index + c]! +
							PAIR_WEIGHTS[tap]! *
								(source[index + (low - position) * stride + c]! * (1 - fraction) +
									source[index + (high - position) * stride + c]! * fraction);
					}
				}
			}
		}
	}
	return result;
}

function smoothSlopes(field: Float32Array, size: number, radius: number) {
	if (radius === 0) return field;
	const level = Math.min(Math.max(Math.ceil(Math.log2(radius / 6)), 0), Math.log2(size));
	let current = field;
	let currentSize = size;
	for (let i = 0; i < level; i++) {
		current = downsample(current, currentSize);
		currentSize /= 2;
	}
	const effectiveRadius = radius / 2 ** level;
	current = blurAxis(current, currentSize, effectiveRadius, false);
	current = blurAxis(current, currentSize, effectiveRadius, true);
	for (let i = 0; i < level; i++) {
		current = upsample(current, currentSize);
		currentSize *= 2;
	}
	return current;
}

export function createSvgSurface(
	diameter: number,
	optics: Pick<SvgMagnifierOptics, "bezelWidth" | "thickness" | "displacementBlur">,
) {
	// Read reactive options once, before entering the pixel loops.
	const { bezelWidth: requestedBezelWidth, thickness, displacementBlur } = optics;
	const pixels = MAP_SIZE;
	const extent = svgSamplingExtent(diameter);
	const pixelSize = extent / pixels;
	const radius = diameter / 2;
	const heights = new Float32Array(pixels * pixels);
	const field = new Float32Array(pixels * pixels * 3);
	for (let y = 0; y < pixels; y++) {
		const py = (y + 0.5) * pixelSize - extent / 2;
		for (let x = 0; x < pixels; x++) {
			const px = (x + 0.5) * pixelSize - extent / 2;
			const length = Math.hypot(px, py);
			const distance = length - radius;
			const coverageProgress = Math.max(0, Math.min(1, distance / (1.4 * pixelSize)));
			const coverage = 1 - coverageProgress ** 2 * (3 - 2 * coverageProgress);
			const bezelWidth = Math.max(
				requestedBezelWidth,
				2 * pixelSize * Math.max((Math.abs(px) + Math.abs(py)) / length, 0.75),
			);
			const u = 1 - Math.max(0, Math.min(1, -distance / bezelWidth));
			const height = Math.sqrt(Math.max(1 - u ** 4, 0.0001));
			const slope = (-2 * u ** 3) / height;
			const index = y * pixels + x;
			heights[index] = coverage > 0 ? thickness + (1 - height) * bezelWidth : 0;
			field[index * 3] = (px / length) * slope * coverage;
			field[index * 3 + 1] = (py / length) * slope * coverage;
			field[index * 3 + 2] = coverage;
		}
	}
	const slopes = smoothSlopes(field, pixels, displacementBlur / pixelSize);
	for (let i = 0; i < slopes.length; i += 3) {
		const coverage = slopes[i + 2]!;
		const sx = coverage > 0.0001 ? slopes[i]! / coverage : 0;
		const sy = coverage > 0.0001 ? slopes[i + 1]! / coverage : 0;
		const length = Math.hypot(sx, sy, 1);
		slopes[i] = sx / length;
		slopes[i + 1] = sy / length;
		slopes[i + 2] = 1 / length;
	}
	return { heights, normals: slopes, pixels, extent };
}

export function createSvgDisplacementMap(
	surface: ReturnType<typeof createSvgSurface>,
	optics: Pick<SvgMagnifierOptics, "ior" | "displacementFactor" | "dispersion">,
) {
	const { heights, normals, pixels, extent } = surface;
	const { ior: requestedIor, displacementFactor, dispersion } = optics;
	const baseIor = Math.max(requestedIor, 1.0001);
	const iors = dispersion > 0 ? [baseIor + dispersion, baseIor, baseIor - dispersion] : [baseIor];
	const canvas = document.createElement("canvas");
	canvas.width = canvas.height = pixels;
	const context = canvas.getContext("2d")!;
	const image = context.createImageData(pixels, pixels);
	const maps = iors.map((ior) => {
		let maximum = 0;
		const displacement = new Float32Array(pixels * pixels * 2);
		const eta = 1 / Math.max(ior, 1.0001);
		for (let i = 0; i < heights.length; i++) {
			const nz = normals[i * 3 + 2]!;
			const term = -eta * nz + Math.sqrt(1 - eta * eta * (1 - nz * nz));
			const factor = (-term / Math.max(eta + term * nz, 0.0001)) * heights[i]! * displacementFactor;
			const dx = normals[i * 3]! * factor;
			const dy = normals[i * 3 + 1]! * factor;
			displacement[i * 2] = dx;
			displacement[i * 2 + 1] = dy;
			maximum = Math.max(maximum, Math.abs(dx), Math.abs(dy));
		}
		const scale = maximum * 2;
		for (let i = 0; i < heights.length; i++) {
			image.data[i * 4] = Math.round(
				(0.5 + (scale === 0 ? 0 : displacement[i * 2]! / scale)) * 255,
			);
			image.data[i * 4 + 1] = Math.round(
				(0.5 + (scale === 0 ? 0 : displacement[i * 2 + 1]! / scale)) * 255,
			);
			image.data[i * 4 + 2] = 0;
			image.data[i * 4 + 3] = 255;
		}
		context.putImageData(image, 0, 0);
		const url = canvas.toDataURL();
		return { url, scale };
	});
	return { maps, extent };
}
