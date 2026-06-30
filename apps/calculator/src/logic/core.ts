import Decimal from "decimal.js";
import { evaluateTerms } from "./evaluator";
import { isBinaryOperator, isPostfixOperator, isPrefixOperator } from "./operators";
import { numberTerm, operatorTerm, variableTerm } from "./terms";
import type { AngleMode, CalculatorCoreState, OperatorKey, Term, VariableName } from "./types";

export function initialCoreState(): CalculatorCoreState {
	return {
		terms: [],
		displayMode: "input",
		isError: false,
		ans: "0",
		lastResult: "0",
		angleMode: "deg",
	};
}

export function inputDigit(core: CalculatorCoreState, digit: string): CalculatorCoreState {
	const next = prepareForNumericInput(core);
	const terms = [...next.terms];
	const last = terms[terms.length - 1];

	if (last?.type === "number") {
		let value = last.value;
		if (last.value === "0") {
			value = digit;
		} else if (last.value === "-") {
			value = `-${digit}`;
		} else if (last.value === "-0") {
			value = `-${digit}`;
		} else {
			value = `${last.value}${digit}`;
		}
		terms[terms.length - 1] = numberTerm(value);
	} else {
		terms.push(numberTerm(digit));
	}

	return markInput({ ...next, terms });
}

export function inputDecimalPoint(core: CalculatorCoreState): CalculatorCoreState {
	const next = prepareForNumericInput(core);
	const terms = [...next.terms];
	const last = terms[terms.length - 1];

	if (last?.type === "number") {
		if (last.value === "-") {
			terms[terms.length - 1] = numberTerm("-0.");
		} else if (!last.value.includes(".")) {
			terms[terms.length - 1] = numberTerm(`${last.value}.`);
		}
	} else {
		terms.push(numberTerm("0."));
	}

	return markInput({ ...next, terms });
}

export function useOperator(core: CalculatorCoreState, key: OperatorKey): CalculatorCoreState {
	if (core.isError) return core;
	if (key === "negate") return toggleNegate(core);

	const next = core.displayMode === "display" ? continueFromResult(core, key) : core;
	const terms = [...next.terms];
	const last = terms[terms.length - 1];

	if (key === "leftParen") {
		terms.push(operatorTerm(key));
		return markInput({ ...next, terms });
	}

	if (key === "rightParen") {
		if (
			terms.length === 0 ||
			(last?.type === "operator" && last.key !== "rightParen" && !isPostfixOperator(last.key))
		) {
			return next;
		}
		terms.push(operatorTerm(key));
		return markInput({ ...next, terms });
	}

	if (isBinaryOperator(key)) {
		if (terms.length === 0) return next;
		if (last?.type === "operator" && isBinaryOperator(last.key)) {
			terms[terms.length - 1] = operatorTerm(key);
		} else if (
			last?.type === "operator" &&
			last.key !== "rightParen" &&
			!isPostfixOperator(last.key)
		) {
			return next;
		} else {
			terms.push(operatorTerm(key));
		}
		return markInput({ ...next, terms });
	}

	if (isPrefixOperator(key)) {
		terms.push(operatorTerm(key));
		return markInput({ ...next, terms });
	}

	if (isPostfixOperator(key)) {
		if (
			terms.length === 0 ||
			(last?.type === "operator" && last.key !== "rightParen" && !isPostfixOperator(last.key))
		) {
			return next;
		}
		terms.push(operatorTerm(key));
		return markInput({ ...next, terms });
	}

	return next;
}

export function insertVariable(core: CalculatorCoreState, name: VariableName): CalculatorCoreState {
	const next =
		core.displayMode === "display" ? { ...core, terms: [], displayMode: "input" as const } : core;
	return markInput({ ...next, isError: false, terms: [...next.terms, variableTerm(name)] });
}

export function insertValue(core: CalculatorCoreState, value: string): CalculatorCoreState {
	const next =
		core.displayMode === "display" ? { ...core, terms: [], displayMode: "input" as const } : core;
	return markInput({ ...next, isError: false, terms: [...next.terms, numberTerm(value)] });
}

export function evaluate(core: CalculatorCoreState): CalculatorCoreState {
	if (core.isError || core.terms.length === 0 || core.displayMode === "display") return core;

	const terms = trimTrailingOperators(core.terms);
	if (terms.length === 0) return core;

	const result = evaluateTerms(terms, core.angleMode, core.ans);
	if (!result.ok) return { ...core, isError: true, displayMode: "display" };

	const lastResult = result.value.toString();
	return {
		...core,
		terms,
		isError: false,
		displayMode: "display",
		lastResult,
		ans: lastResult,
	};
}

export function removeLast(core: CalculatorCoreState): CalculatorCoreState {
	if (core.isError) return resetAll(core);
	if (core.displayMode === "display") return clearEntry(core);
	if (core.terms.length === 0) return core;

	const terms = [...core.terms];
	const last = terms[terms.length - 1]!;
	if (last.type === "number" && last.value.length > 1 && last.value !== "-0") {
		const value = last.value.slice(0, -1);
		terms[terms.length - 1] = numberTerm(value === "-" ? "-0" : value);
	} else {
		terms.pop();
	}

	return markInput({ ...core, terms });
}

export function clearEntry(core: CalculatorCoreState): CalculatorCoreState {
	return {
		...initialCoreState(),
		angleMode: core.angleMode,
	};
}

export function resetAll(core: CalculatorCoreState): CalculatorCoreState {
	return {
		...initialCoreState(),
		angleMode: core.angleMode,
	};
}

export function setAngleMode(core: CalculatorCoreState, angleMode: AngleMode): CalculatorCoreState {
	return { ...core, angleMode };
}

export function currentNumericValue(core: CalculatorCoreState) {
	if (core.isError) return "0";
	if (core.displayMode === "display") return core.lastResult;

	const result = evaluateTerms(trimTrailingOperators(core.terms), core.angleMode, core.ans);
	if (result.ok) return result.value.toString();

	for (let i = core.terms.length - 1; i >= 0; i--) {
		const term = core.terms[i]!;
		if (term.type === "number") {
			try {
				return new Decimal(term.value).toString();
			} catch {
				return "0";
			}
		}
	}

	return "0";
}

function prepareForNumericInput(core: CalculatorCoreState): CalculatorCoreState {
	if (core.isError || core.displayMode === "display") {
		return { ...initialCoreState(), angleMode: core.angleMode, ans: core.ans };
	}

	return core;
}

function continueFromResult(core: CalculatorCoreState, key: OperatorKey): CalculatorCoreState {
	if (isBinaryOperator(key) || isPostfixOperator(key)) {
		return { ...core, terms: [variableTerm("ans")], displayMode: "input" };
	}

	return { ...core, terms: [], displayMode: "input" };
}

function toggleNegate(core: CalculatorCoreState): CalculatorCoreState {
	const next =
		core.displayMode === "display" ? { ...core, terms: [numberTerm(core.lastResult)] } : core;
	const terms = [...next.terms];
	const last = terms[terms.length - 1];

	if (last?.type === "number") {
		const value = last.value.startsWith("-") ? last.value.slice(1) || "0" : `-${last.value}`;
		terms[terms.length - 1] = numberTerm(value);
	} else {
		terms.push(numberTerm("-"));
	}

	return markInput({ ...next, terms, displayMode: "input" });
}

function trimTrailingOperators(terms: Term[]) {
	const trimmed = [...terms];
	while (trimmed.length > 0) {
		const last = trimmed[trimmed.length - 1]!;
		if (last.type !== "operator") break;
		if (last.key === "rightParen" || isPostfixOperator(last.key)) break;
		trimmed.pop();
	}
	return trimmed;
}

function markInput(core: CalculatorCoreState): CalculatorCoreState {
	return { ...core, isError: false, displayMode: "input" };
}
