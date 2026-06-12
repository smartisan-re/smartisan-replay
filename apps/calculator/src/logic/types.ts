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
