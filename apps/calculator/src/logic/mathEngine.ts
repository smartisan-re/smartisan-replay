import Decimal from "decimal.js";
import type { AngleMode, CalcResult, OperatorKey } from "./types";

Decimal.set({
	precision: 64,
	rounding: Decimal.ROUND_HALF_UP,
});

const ZERO = new Decimal(0);
const ONE = new Decimal(1);
const TWO = new Decimal(2);
const PI = Decimal.acos(-1);

export { Decimal };

export function calculateOperation(
	key: OperatorKey,
	values: Decimal[],
	angleMode: AngleMode,
): CalcResult {
	try {
		const result = key === "negate" ? values[0]?.negated() : runOperation(key, values, angleMode);

		if (result == null || !result.isFinite() || result.isNaN()) {
			return { ok: false, error: "domain" };
		}

		return { ok: true, value: result };
	} catch {
		return { ok: false, error: "unknown" };
	}
}

function runOperation(key: OperatorKey, values: Decimal[], angleMode: AngleMode): Decimal | null {
	const unaryValue = () => values[0] ?? null;
	const binaryValue = (): [Decimal, Decimal] | null => {
		const a = values[0];
		const b = values[1];
		return a && b ? [a, b] : null;
	};

	switch (key) {
		case "add": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return a.plus(b);
		}
		case "subtract": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return a.minus(b);
		}
		case "multiply": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return a.times(b);
		}
		case "divide": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			if (b.isZero()) return null;
			return a.div(b);
		}
		case "power": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return a.pow(b);
		}
		case "root": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return nthRoot(a, b);
		}
		case "ee": {
			const pair = binaryValue();
			if (!pair) return null;
			const [a, b] = pair;
			return a.times(new Decimal(10).pow(b));
		}
		case "mod": {
			const a = unaryValue();
			if (!a) return null;
			return a.div(100);
		}
		case "reciprocal": {
			const a = unaryValue();
			if (!a) return null;
			if (a.isZero()) return null;
			return ONE.div(a);
		}
		case "square": {
			const a = unaryValue();
			if (!a) return null;
			return a.pow(2);
		}
		case "cube": {
			const a = unaryValue();
			if (!a) return null;
			return a.pow(3);
		}
		case "factorial": {
			const a = unaryValue();
			if (!a) return null;
			return factorial(a);
		}
		case "sqrt": {
			const a = unaryValue();
			if (!a) return null;
			if (a.isNegative()) return null;
			return a.sqrt();
		}
		case "log10": {
			const a = unaryValue();
			if (!a) return null;
			if (!a.isPositive()) return null;
			return a.log(10);
		}
		case "ln": {
			const a = unaryValue();
			if (!a) return null;
			if (!a.isPositive()) return null;
			return a.ln();
		}
		case "log2": {
			const a = unaryValue();
			if (!a) return null;
			if (!a.isPositive()) return null;
			return a.log(2);
		}
		case "sin": {
			const a = unaryValue();
			if (!a) return null;
			return toRadians(a, angleMode).sin();
		}
		case "cos": {
			const a = unaryValue();
			if (!a) return null;
			return normalizeTrig(toRadians(a, angleMode).cos());
		}
		case "tan": {
			const a = unaryValue();
			if (!a) return null;
			return tan(a, angleMode);
		}
		case "asin": {
			const a = unaryValue();
			if (!a) return null;
			if (a.abs().gt(1)) return null;
			return fromRadians(a.asin(), angleMode);
		}
		case "acos": {
			const a = unaryValue();
			if (!a) return null;
			if (a.abs().gt(1)) return null;
			return fromRadians(a.acos(), angleMode);
		}
		case "atan": {
			const a = unaryValue();
			if (!a) return null;
			return fromRadians(a.atan(), angleMode);
		}
		case "sinh": {
			const a = unaryValue();
			if (!a) return null;
			return a.sinh();
		}
		case "cosh": {
			const a = unaryValue();
			if (!a) return null;
			return a.cosh();
		}
		case "tanh": {
			const a = unaryValue();
			if (!a) return null;
			return a.tanh();
		}
		case "asinh": {
			const a = unaryValue();
			if (!a) return null;
			return a.asinh();
		}
		case "acosh": {
			const a = unaryValue();
			if (!a) return null;
			if (a.lt(1)) return null;
			return a.acosh();
		}
		case "atanh": {
			const a = unaryValue();
			if (!a) return null;
			if (a.abs().gte(1)) return null;
			return a.atanh();
		}
		case "exp": {
			const a = unaryValue();
			if (!a) return null;
			return a.exp();
		}
		case "pow2": {
			const a = unaryValue();
			if (!a) return null;
			return TWO.pow(a);
		}
		case "negate": {
			const a = unaryValue();
			if (!a) return null;
			return a.negated();
		}
		default:
			return null;
	}
}

function toRadians(value: Decimal, angleMode: AngleMode) {
	return angleMode === "rad" ? value : value.times(PI).div(180);
}

function fromRadians(value: Decimal, angleMode: AngleMode) {
	return angleMode === "rad" ? value : value.times(180).div(PI);
}

function tan(value: Decimal, angleMode: AngleMode) {
	if (angleMode === "deg") {
		const normalized = value.mod(180).abs();
		if (normalized.eq(90)) return null;
	}

	return normalizeTrig(toRadians(value, angleMode).tan());
}

function normalizeTrig(value: Decimal) {
	const epsilon = new Decimal(10).pow(-Decimal.precision + 8);
	return value.abs().lt(epsilon) ? ZERO : value;
}

function nthRoot(index: Decimal, value: Decimal) {
	if (index.isZero()) return null;
	if (value.isNegative()) {
		if (!index.isInteger()) return null;
		const absRoot = value.abs().pow(ONE.div(index));
		return index.mod(2).abs().eq(1) ? absRoot.negated() : null;
	}

	return value.pow(ONE.div(index));
}

function factorial(value: Decimal): Decimal | null {
	const sign = value.isNegative() ? -1 : 1;
	const absValue = value.abs();
	if (!absValue.isInteger()) {
		const result = gamma(absValue.plus(1));
		if (result == null) return null;
		return sign < 0 ? result.negated() : result;
	}
	if (absValue.gt(1000)) return null;

	let result = ONE;
	for (let i = 2; i <= absValue.toNumber(); i++) {
		result = result.times(i);
	}
	return sign < 0 ? result.negated() : result;
}

function gamma(value: Decimal): Decimal | null {
	const n = value.toNumber();
	if (!Number.isFinite(n) || n <= 0 || n >= 173) return null;

	const p = [
		676.5203681218851, -1259.1392167224028, 771.3234287776531, -176.6150291621406,
		12.507343278686905, -0.13857109526572012, 9.984369578019572e-6, 1.5056327351493116e-7,
	];

	if (n < 0.5) {
		return new Decimal(
			Math.PI / (Math.sin(Math.PI * n) * gamma(new Decimal(1).minus(n))!.toNumber()),
		);
	}

	let x = 0.9999999999998099;
	const z = n - 1;
	for (let i = 0; i < p.length; i++) {
		x += p[i]! / (z + i + 1);
	}
	const t = z + p.length - 0.5;
	return new Decimal(Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x);
}
