export type EasingName =
	| "LINEAR"
	| "QUAD_OUT"
	| "CUBIC_IN"
	| "CUBIC_OUT"
	| "CUBIC_IN_OUT"
	| "QUART_OUT"
	| "SINE_IN_OUT"
	| "SINE_OUT";

export function ease(name: EasingName, value: number): number {
	const t = Math.min(1, Math.max(0, value));

	switch (name) {
		case "QUAD_OUT":
			return 1 - (1 - t) ** 2;
		case "CUBIC_IN":
			return t ** 3;
		case "CUBIC_OUT":
			return 1 - (1 - t) ** 3;
		case "CUBIC_IN_OUT":
			return t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
		case "QUART_OUT":
			return 1 - (1 - t) ** 4;
		case "SINE_OUT":
			return Math.sin((t * Math.PI) / 2);
		case "SINE_IN_OUT":
			return -(Math.cos(Math.PI * t) - 1) / 2;
		case "LINEAR":
		default:
			return t;
	}
}
