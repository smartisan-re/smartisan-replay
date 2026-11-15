/** Shared, source-backed Gaussian protocol used by wallpaper and live Cell blur. */
export function gaussianKernel(radius: number) {
	if (!Number.isInteger(radius) || radius <= 0) {
		throw new RangeError("Gaussian radius must be a positive integer");
	}
	// Source: `MaterialDef.a(int)` uses sigma = radius / 3 and normalizes the
	// inclusive [-radius, radius] kernel before generating the GLSL taps.
	const sigma = radius / 3;
	const denominator = 2 * sigma * sigma;
	const weights = Array.from({ length: radius * 2 + 1 }, (_, index) => {
		const offset = index - radius;
		return Math.exp(-(offset * offset) / denominator);
	});
	const total = weights.reduce((sum, weight) => sum + weight, 0);
	return weights.map((weight) => weight / total);
}

export interface GaussianPassStep {
	readonly x: number;
	readonly y: number;
}

export function gaussianPassStepsForTarget(
	windowWidth: number,
	windowHeight: number,
	targetWidth: number,
	targetHeight: number,
	pairs: number,
): readonly GaussianPassStep[] {
	return Array.from({ length: pairs }, (_, pairIndex) => {
		const firstPair = pairIndex === 0;
		return [
			{ x: 1 / (firstPair ? windowWidth : targetWidth), y: 0 },
			{ x: 0, y: 1 / (firstPair ? windowHeight : targetHeight) },
		] as const;
	}).flat();
}

/**
 * Source: `GaussianBlurEffectMaterial.e()/s()/t()`. The first H/V pair uses
 * full-window texel offsets; later pairs use the local target dimensions.
 */
export function originalGaussianPassSteps(
	width: number,
	height: number,
	downsample: number,
	pairs: number,
): readonly GaussianPassStep[] {
	return gaussianPassStepsForTarget(width, height, width / downsample, height / downsample, pairs);
}

export const GAUSSIAN_VERTEX = `
in vec2 aPosition;
in vec2 aUV;

uniform mat3 uProjectionMatrix;
uniform mat3 uWorldTransformMatrix;
uniform mat3 uTransformMatrix;

out vec2 vUV;

void main(void) {
	mat3 modelViewProjectionMatrix = uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix;
	gl_Position = vec4((modelViewProjectionMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
	vUV = aUV;
}
`;

/** Generates the recovered tap body while each caller owns its UV space. */
export function gaussianSampleStatements(radius: number, coordinateAt: (offset: number) => string) {
	return gaussianKernel(radius)
		.map(
			(weight, index) =>
				`sum += texture(uTexture, ${coordinateAt(index - radius)}) * ${String(weight)};`,
		)
		.join("\n\t");
}
