import type { Container } from "@liquid-dom/core";

export type MagnifierOptics = Pick<
	Container,
	| "blur"
	| "bezelWidth"
	| "thickness"
	| "ior"
	| "displacementFactor"
	| "displacementBlur"
	| "dispersion"
	| "surfaceProfile"
>;

export interface MagnifierParameters {
	backend: "webgpu" | "svg";
	magnification: number;
	size: number;
	webgpu: MagnifierOptics;
	svg: SvgMagnifierOptics;
}

export type SvgMagnifierOptics = Omit<MagnifierOptics, "surfaceProfile">;

export function createMagnifierParameters(
	backend: MagnifierParameters["backend"],
): MagnifierParameters {
	return {
		backend,
		magnification: 2,
		size: 180,
		webgpu: {
			blur: 0,
			bezelWidth: 12,
			thickness: 0,
			ior: 1.1,
			displacementFactor: 1.2,
			displacementBlur: 10,
			dispersion: 0.05,
			surfaceProfile: "concave",
		},
		// DOM replica with liquid-dom's concave surface, without lighting or tint.
		svg: {
			blur: 0,
			bezelWidth: 12,
			thickness: 0,
			ior: 1.1,
			displacementFactor: 1.2,
			displacementBlur: 10,
			dispersion: 0.05,
		},
	};
}
