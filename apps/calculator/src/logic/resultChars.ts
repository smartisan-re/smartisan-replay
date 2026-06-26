import type { ResultChar } from "./types";

export function currentResultChars(text: string): ResultChar[] {
	if (text === "ERROR") return ["error"];
	if (text === "ANS") return ["a", "n", "s"];
	const chars = [...text];
	return chars.map((char, index) => resultChar(char, index, chars));
}

function resultChar(char: string, index: number, chars: string[]): ResultChar {
	if (isDigit(char)) return char;

	switch (char) {
		case "E":
			return isScientificNotationE(index, chars) ? "e" : "_unknown";
		case "+":
			return "add";
		case "-":
			return "minus";
		case "'":
			return "comma";
		case ".":
			return "point";
		default:
			return "_unknown";
	}
}

function isScientificNotationE(index: number, chars: string[]) {
	const previous = chars[index - 1];
	const next = chars[index + 1];

	return (
		previous != null && isDigit(previous) && (next === "+" || next === "-" || isDigit(next ?? ""))
	);
}

function isDigit(
	char: string,
): char is Extract<ResultChar, "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"> {
	return /^[0-9]$/.test(char);
}
