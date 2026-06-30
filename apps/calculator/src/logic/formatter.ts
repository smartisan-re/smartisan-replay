import Decimal from "decimal.js";
import { termText, termsText } from "./terms";
import type { CalculatorCoreState, ClearControl, Term, VariableTerm } from "./types";

export function formatDecimal(value: Decimal, maxDigits: number) {
	if (!value.isFinite() || value.isNaN()) return "ERROR";
	if (value.isZero() && value.isNegative()) return "-0";

	const significantDigits =
		value.abs().lt(1) && !value.isZero() ? Math.max(1, maxDigits - 1) : maxDigits;
	const normalized = value.toSignificantDigits(significantDigits);
	const fixedText = normalized.toFixed();
	let text =
		countVisibleDigits(fixedText) <= maxDigits
			? fixedText
			: normalized.toExponential(significantDigits - 1);
	text = text.replace("e", "E");

	if (!text.includes("E") && text.includes(".")) {
		text = text.replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, "");
	}

	return text.includes("E") ? text : groupIntegerPart(text);
}

function countVisibleDigits(text: string) {
	return text.replace("-", "").replace(".", "").length;
}

function groupIntegerPart(text: string) {
	const sign = text.startsWith("-") ? "-" : "";
	const unsigned = sign ? text.slice(1) : text;
	const [integerPart, decimalPart] = unsigned.split(".");
	const groupedInteger = integerPart!.replace(/\B(?=(\d{3})+(?!\d))/g, "'");

	return decimalPart == null
		? `${sign}${groupedInteger}`
		: `${sign}${groupedInteger}.${decimalPart}`;
}

export function currentInputText(core: CalculatorCoreState) {
	const text = core.terms.length === 0 ? "0" : termsText(core.terms);
	if (core.displayMode === "display" && core.terms.length > 0) return `${text}=`;
	return text;
}

export function currentResultText(core: CalculatorCoreState, maxDigits: number) {
	if (core.isError) return "ERROR";
	if (core.displayMode === "display") return formatDecimal(new Decimal(core.lastResult), maxDigits);

	const lastValue = readLastValueText(core.terms);
	if (lastValue != null) return lastValue;

	return "0";
}

export function clearControl(core: CalculatorCoreState): ClearControl {
	if (core.isError) return "allClear";
	if (core.displayMode === "display") return "clear";
	if (core.terms.length === 0) return "allClear";
	return "delete";
}

export function copyValue(core: CalculatorCoreState, maxDigits: number) {
	return core.isError ? "ERROR" : currentResultText(core, maxDigits);
}

function readLastValueText(terms: Term[]) {
	for (let i = terms.length - 1; i >= 0; i--) {
		const term = terms[i]!;
		if (term.type === "number") return groupIntegerPart(term.value);
		if (term.type === "variable") return variableResultText(term);
	}

	return null;
}

function variableResultText(term: VariableTerm) {
	if (term.name === "ans") return "ANS";
	return termText(term);
}
