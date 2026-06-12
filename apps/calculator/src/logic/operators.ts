import type { OperatorKey } from "./types";

export type OperatorAssociativity = "left" | "right";

export type OperatorDefinition = {
	key: OperatorKey;
	symbol: string;
	precedence: number;
	arity: 0 | 1 | 2;
	leftBinding: boolean;
	rightBinding: boolean;
	associativity: OperatorAssociativity;
};

export const operators: Record<OperatorKey, OperatorDefinition> = {
	add: binary("add", "+", 2),
	subtract: binary("subtract", "-", 2),
	multiply: binary("multiply", "*", 3),
	divide: binary("divide", "/", 3),
	power: binary("power", "^", 4),
	root: binary("root", "y√x", 4),
	ee: binary("ee", "ee", 4),

	sqrt: prefix("sqrt", "√", 6),
	log10: prefix("log10", "log", 6),
	ln: prefix("ln", "ln", 6),
	log2: prefix("log2", "log2", 6),
	sin: prefix("sin", "sin", 6),
	cos: prefix("cos", "cos", 6),
	tan: prefix("tan", "tan", 6),
	asin: prefix("asin", "asin", 6),
	acos: prefix("acos", "acos", 6),
	atan: prefix("atan", "atan", 6),
	sinh: prefix("sinh", "sinh", 6),
	cosh: prefix("cosh", "cosh", 6),
	tanh: prefix("tanh", "tanh", 6),
	asinh: prefix("asinh", "asinh", 6),
	acosh: prefix("acosh", "acosh", 6),
	atanh: prefix("atanh", "atanh", 6),
	exp: prefix("exp", "e^", 6),
	pow2: prefix("pow2", "2^", 6),
	negate: prefix("negate", "-", 6),

	mod: postfix("mod", "%", 8),
	reciprocal: postfix("reciprocal", "^-1", 8),
	square: postfix("square", "^2", 8),
	cube: postfix("cube", "^3", 8),
	factorial: postfix("factorial", "!", 8),

	leftParen: {
		key: "leftParen",
		symbol: "(",
		precedence: 0,
		arity: 0,
		leftBinding: false,
		rightBinding: true,
		associativity: "right",
	},
	rightParen: {
		key: "rightParen",
		symbol: ")",
		precedence: 9,
		arity: 0,
		leftBinding: true,
		rightBinding: false,
		associativity: "left",
	},
};

export function isBinaryOperator(key: OperatorKey) {
	return operators[key].arity === 2;
}

export function isPrefixOperator(key: OperatorKey) {
	const operator = operators[key];
	return operator.arity === 1 && !operator.leftBinding && operator.rightBinding;
}

export function isPostfixOperator(key: OperatorKey) {
	const operator = operators[key];
	return operator.arity === 1 && operator.leftBinding && !operator.rightBinding;
}

function binary(
	key: OperatorKey,
	symbol: string,
	precedence: number,
	associativity: OperatorAssociativity = "left",
): OperatorDefinition {
	return {
		key,
		symbol,
		precedence,
		arity: 2,
		leftBinding: true,
		rightBinding: true,
		associativity,
	};
}

function prefix(key: OperatorKey, symbol: string, precedence: number): OperatorDefinition {
	return {
		key,
		symbol,
		precedence,
		arity: 1,
		leftBinding: false,
		rightBinding: true,
		associativity: "right",
	};
}

function postfix(key: OperatorKey, symbol: string, precedence: number): OperatorDefinition {
	return {
		key,
		symbol,
		precedence,
		arity: 1,
		leftBinding: true,
		rightBinding: false,
		associativity: "left",
	};
}
