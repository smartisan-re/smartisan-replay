import type Decimal from "decimal.js";

export type AngleMode = "deg" | "rad";
export type DisplayMode = "input" | "display";
export type ClearControl = "delete" | "clear" | "allClear";

export type VariableName = "ans" | "pi" | "random";

export type OperatorKey =
	| "add"
	| "subtract"
	| "multiply"
	| "divide"
	| "mod"
	| "reciprocal"
	| "square"
	| "cube"
	| "power"
	| "sqrt"
	| "root"
	| "factorial"
	| "log10"
	| "ln"
	| "log2"
	| "sin"
	| "cos"
	| "tan"
	| "asin"
	| "acos"
	| "atan"
	| "sinh"
	| "cosh"
	| "tanh"
	| "asinh"
	| "acosh"
	| "atanh"
	| "exp"
	| "pow2"
	| "ee"
	| "negate"
	| "leftParen"
	| "rightParen";

export type NumberTerm = {
	type: "number";
	value: string;
};

export type OperatorTerm = {
	type: "operator";
	key: OperatorKey;
};

export type VariableTerm = {
	type: "variable";
	name: VariableName;
	value?: string;
};

export type Term = NumberTerm | OperatorTerm | VariableTerm;

export type InputChar =
	| "_unknown"
	| "blank"
	| "frac"
	| "mod"
	| "left_parent"
	| "right_parent"
	| "pi"
	| "sqrt"
	| "plus"
	| "minus"
	| "multiply"
	| "div"
	| "0"
	| "1"
	| "2"
	| "3"
	| "4"
	| "5"
	| "6"
	| "7"
	| "8"
	| "9"
	| "super_0"
	| "super_1"
	| "super_2"
	| "super_3"
	| "super_4"
	| "super_5"
	| "super_6"
	| "super_7"
	| "super_8"
	| "super_9"
	| "super_minus_1"
	| "x_small"
	| "x_upper"
	| "l_small"
	| "o_small"
	| "g_small"
	| "s_small"
	| "i_small"
	| "n_small"
	| "c_small"
	| "t_small"
	| "a_small"
	| "h_small"
	| "e_small"
	| "dot"
	| "e"
	| "r"
	| "a"
	| "negative"
	| "power"
	| "pound"
	| "equals";

export type ResultChar =
	| "_unknown"
	| "0"
	| "1"
	| "2"
	| "3"
	| "4"
	| "5"
	| "6"
	| "7"
	| "8"
	| "9"
	| "a"
	| "e"
	| "n"
	| "s"
	| "add"
	| "minus"
	| "comma"
	| "point"
	| "error";

export type CalcError =
	| "divisionByZero"
	| "domain"
	| "malformedExpression"
	| "overflow"
	| "unknown";

export type CalcResult =
	| {
			ok: true;
			value: Decimal;
	  }
	| {
			ok: false;
			error: CalcError;
	  };

export type CalculatorCoreState = {
	terms: Term[];
	displayMode: DisplayMode;
	isError: boolean;
	ans: string;
	lastResult: string;
	angleMode: AngleMode;
};

export type MemoryState = {
	value: string;
	hasValue: boolean;
};
