import type { CalculatorCoreState, InputChar, OperatorKey, Term, VariableName } from "./types";

export function currentInputChars(core: CalculatorCoreState): InputChar[] {
	const chars = core.terms.length === 0 ? numberChars("0") : core.terms.flatMap(termChars);
	if (core.displayMode === "display" && core.terms.length > 0) return [...chars, "equals"];
	return chars;
}

function termChars(term: Term): InputChar[] {
	if (term.type === "number") return numberChars(term.value);
	if (term.type === "variable") return variableChars(term.name);
	return operatorChars(term.key);
}

function numberChars(value: string): InputChar[] {
	return [...value].map((char, index) => {
		if (char === "-") return index === 0 ? "negative" : "minus";
		if (char === ".") return "dot";
		if (isDigit(char)) return char;
		return "_unknown";
	});
}

function variableChars(name: VariableName): InputChar[] {
	if (name === "pi") return ["pi"];
	if (name === "random") return ["r", "a_small", "n_small", "pound"];
	return ["a", "n_small", "s_small"];
}

function operatorChars(key: OperatorKey): InputChar[] {
	switch (key) {
		case "add":
			return ["plus"];
		case "subtract":
			return ["minus"];
		case "multiply":
			return ["multiply"];
		case "divide":
			return ["div"];
		case "mod":
			return ["mod"];
		case "leftParen":
			return ["left_parent"];
		case "rightParen":
			return ["right_parent"];
		case "negate":
			return ["negative"];
		case "power":
			return ["power"];
		case "reciprocal":
			return ["power", "super_minus_1"];
		case "square":
			return ["power", "super_2"];
		case "cube":
			return ["power", "super_3"];
		case "factorial":
			return ["frac"];
		case "sqrt":
			return ["sqrt"];
		case "root":
			return ["x_upper", "sqrt"];
		case "log10":
			return ["l_small", "o_small", "g_small", "blank"];
		case "log2":
			return ["l_small", "o_small", "g_small", "super_2", "blank"];
		case "ln":
			return ["l_small", "n_small", "blank"];
		case "sin":
			return ["s_small", "i_small", "n_small", "blank"];
		case "cos":
			return ["c_small", "o_small", "s_small", "blank"];
		case "tan":
			return ["t_small", "a_small", "n_small", "blank"];
		case "asin":
			return ["s_small", "i_small", "n_small", "power", "super_minus_1", "blank"];
		case "acos":
			return ["c_small", "o_small", "s_small", "power", "super_minus_1", "blank"];
		case "atan":
			return ["t_small", "a_small", "n_small", "power", "super_minus_1", "blank"];
		case "sinh":
			return ["s_small", "i_small", "n_small", "h_small", "blank"];
		case "cosh":
			return ["c_small", "o_small", "s_small", "h_small", "blank"];
		case "tanh":
			return ["t_small", "a_small", "n_small", "h_small", "blank"];
		case "asinh":
			return ["s_small", "i_small", "n_small", "h_small", "power", "super_minus_1", "blank"];
		case "acosh":
			return ["c_small", "o_small", "s_small", "h_small", "power", "super_minus_1", "blank"];
		case "atanh":
			return ["t_small", "a_small", "n_small", "h_small", "power", "super_minus_1", "blank"];
		case "exp":
			return ["e_small", "power"];
		case "pow2":
			return ["2", "power"];
		case "ee":
			return ["e", "e"];
		default:
			return ["_unknown"];
	}
}

function isDigit(
	char: string,
): char is Extract<InputChar, "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"> {
	return /^[0-9]$/.test(char);
}
