import { calculateOperation, Decimal } from "./mathEngine";
import { isPostfixOperator, isPrefixOperator, operators } from "./operators";
import type { AngleMode, CalcResult, OperatorTerm, Term } from "./types";

export function evaluateTerms(terms: Term[], angleMode: AngleMode, ans: string): CalcResult {
	const rpn = toRpn(terms);
	if (rpn == null) return { ok: false, error: "malformedExpression" };

	const stack: Decimal[] = [];

	for (const term of rpn) {
		if (term.type === "number") {
			const value = decimalOrNull(term.value);
			if (!value) return { ok: false, error: "malformedExpression" };
			stack.push(value);
			continue;
		}

		if (term.type === "variable") {
			if (term.name === "pi") stack.push(Decimal.acos(-1));
			if (term.name === "ans") {
				const value = decimalOrNull(ans);
				if (!value) return { ok: false, error: "malformedExpression" };
				stack.push(value);
			}
			if (term.name === "random") {
				const value = decimalOrNull(term.value ?? "0");
				if (!value) return { ok: false, error: "malformedExpression" };
				stack.push(value);
			}
			continue;
		}

		const operator = operators[term.key];
		if (operator.arity === 0) continue;
		if (stack.length < operator.arity) return { ok: false, error: "malformedExpression" };

		const values = stack.splice(stack.length - operator.arity, operator.arity);
		const result = calculateOperation(term.key, values, angleMode);
		if (!result.ok) return result;
		stack.push(result.value);
	}

	if (stack.length !== 1) return { ok: false, error: "malformedExpression" };
	return { ok: true, value: stack[0]! };
}

function decimalOrNull(value: string) {
	try {
		return new Decimal(value);
	} catch {
		return null;
	}
}

function toRpn(terms: Term[]) {
	const output: Term[] = [];
	const stack: OperatorTerm[] = [];
	let previous: Term | undefined;

	for (const term of terms) {
		if (previous && shouldApplyImplicitMultiplication(previous, term)) {
			if (!pushOperator({ type: "operator", key: "multiply" }, output, stack)) return null;
		}

		if (term.type !== "operator") {
			output.push(term);
			previous = term;
			continue;
		}

		if (!pushOperator(term, output, stack)) return null;
		previous = term;
	}

	while (stack.length > 0) {
		const top = stack.pop()!;
		if (top.key === "leftParen") continue;
		if (top.key === "rightParen") return null;
		output.push(top);
	}

	return output;
}

function pushOperator(term: OperatorTerm, output: Term[], stack: OperatorTerm[]) {
	if (term.key === "leftParen") {
		stack.push(term);
		return true;
	}

	if (term.key === "rightParen") {
		let matched = false;
		while (stack.length > 0) {
			const top = stack.pop()!;
			if (top.key === "leftParen") {
				matched = true;
				break;
			}
			output.push(top);
		}
		return matched;
	}

	const current = operators[term.key];
	while (stack.length > 0) {
		const top = stack[stack.length - 1]!;
		if (top.key === "leftParen") break;

		const previous = operators[top.key];
		const shouldPop =
			current.associativity === "left"
				? current.precedence <= previous.precedence
				: current.precedence < previous.precedence;

		if (!shouldPop) break;
		output.push(stack.pop()!);
	}
	stack.push(term);
	return true;
}

function shouldApplyImplicitMultiplication(left: Term, right: Term) {
	return canEndImplicitMultiplication(left) && canStartImplicitMultiplication(right);
}

function canEndImplicitMultiplication(term: Term) {
	if (term.type !== "operator") return true;
	return term.key === "rightParen" || isPostfixOperator(term.key);
}

function canStartImplicitMultiplication(term: Term) {
	if (term.type !== "operator") return true;
	return term.key === "leftParen" || isPrefixOperator(term.key);
}
