import Decimal from "decimal.js";
import { operators } from "./operators";
import type { OperatorKey, Term, VariableName } from "./types";

export function numberTerm(value: string): Term {
	return { type: "number", value };
}

export function operatorTerm(key: OperatorKey): Term {
	return { type: "operator", key };
}

export function variableTerm(name: VariableName): Term {
	if (name === "random") {
		return { type: "variable", name, value: Decimal.random().toString() };
	}

	return { type: "variable", name };
}

export function termText(term: Term) {
	if (term.type === "number") return term.value;
	if (term.type === "variable") {
		if (term.name === "pi") return "π";
		if (term.name === "random") return "Ran#";
		return "Ans";
	}

	return operators[term.key].symbol;
}

export function termsText(terms: Term[]) {
	return terms.map(termText).join("");
}
