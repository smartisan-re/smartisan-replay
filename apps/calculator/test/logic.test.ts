import { describe, expect, it } from "vitest";
import {
	clearControl,
	currentInputChars,
	clearEntry,
	currentInputText,
	currentNumericValue,
	currentResultText,
	currentResultChars,
	evaluate,
	initialCoreState,
	initialMemoryState,
	inputDecimalPoint,
	inputDigit,
	insertValue,
	insertVariable,
	memoryAdd,
	memoryClear,
	memorySubtract,
	removeLast,
	resetAll,
	setAngleMode,
	useOperator,
} from "../src/logic";
import type { CalculatorCoreState, OperatorKey, VariableName } from "../src/logic";

type Step = (state: CalculatorCoreState) => CalculatorCoreState;

const digit =
	(value: string): Step =>
	(state) =>
		inputDigit(state, value);

const operator =
	(key: OperatorKey): Step =>
	(state) =>
		useOperator(state, key);

const decimalPoint: Step = (state) => inputDecimalPoint(state);

const variable =
	(name: VariableName): Step =>
	(state) =>
		insertVariable(state, name);

const equal: Step = (state) => evaluate(state);

function run(steps: Step[]) {
	return steps.reduce((state, step) => step(state), initialCoreState());
}

function resultText(steps: Step[], maxDigits = 28) {
	return currentResultText(run(steps), maxDigits);
}

describe("calculator core evaluation", () => {
	it("evaluates binary operators with precedence", () => {
		expect(
			resultText([
				digit("1"),
				operator("add"),
				digit("2"),
				operator("multiply"),
				digit("3"),
				equal,
			]),
		).toBe("7");
	});

	it("matches the device by treating chained powers as left associative", () => {
		expect(
			resultText([digit("2"), operator("power"), digit("3"), operator("power"), digit("2"), equal]),
		).toBe("64");
	});

	it("evaluates postfix operators before following binary operators", () => {
		expect(resultText([digit("3"), operator("square"), operator("add"), digit("4"), equal])).toBe(
			"13",
		);
	});

	it("evaluates postfix operators after parentheses", () => {
		expect(
			resultText([
				operator("leftParen"),
				digit("2"),
				operator("add"),
				digit("3"),
				operator("rightParen"),
				operator("square"),
				equal,
			]),
		).toBe("25");
	});

	it("evaluates nested matched parentheses", () => {
		expect(
			resultText([
				operator("leftParen"),
				digit("1"),
				operator("add"),
				operator("leftParen"),
				digit("2"),
				operator("multiply"),
				digit("3"),
				operator("rightParen"),
				operator("rightParen"),
				operator("multiply"),
				digit("4"),
				equal,
			]),
		).toBe("28");
	});

	it("auto-closes missing right parentheses but rejects extra right parentheses", () => {
		const missingRightParen = run([
			operator("leftParen"),
			digit("1"),
			operator("add"),
			digit("2"),
			equal,
		]);
		const extraRightParen = run([digit("1"), operator("rightParen"), equal]);

		expect(currentInputText(missingRightParen)).toBe("(1+2=");
		expect(currentResultText(missingRightParen, 28)).toBe("3");
		expect(currentInputText(extraRightParen)).toBe("1)=");
		expect(currentResultText(extraRightParen, 28)).toBe("ERROR");
	});

	it("inserts implicit multiplication before left parentheses", () => {
		const singleParen = run([digit("2"), operator("leftParen"), digit("3"), equal]);
		const nestedParen = run([
			digit("2"),
			operator("leftParen"),
			digit("3"),
			operator("leftParen"),
			digit("4"),
			equal,
		]);

		expect(currentInputText(singleParen)).toBe("2(3=");
		expect(currentResultText(singleParen, 28)).toBe("6");
		expect(currentInputText(nestedParen)).toBe("2(3(4=");
		expect(currentResultText(nestedParen, 28)).toBe("24");
	});

	it("inserts implicit multiplication before pi", () => {
		expect(resultText([digit("2"), variable("pi"), equal])).toMatch(/^6\.283185307/);
	});

	it("continues a displayed result when the next action is a binary operator", () => {
		const state = run([
			digit("1"),
			operator("add"),
			digit("2"),
			equal,
			operator("multiply"),
			digit("3"),
			equal,
		]);

		expect(currentResultText(state, 28)).toBe("9");
		expect(currentInputText(state)).toBe("Ans*3=");
	});

	it("matches the device display flow when continuing from Ans", () => {
		let state = initialCoreState();
		const step = (action: Step, input: string, result: string) => {
			state = action(state);
			expect(currentInputText(state)).toBe(input);
			expect(currentResultText(state, 28)).toBe(result);
		};

		step(digit("1"), "1", "1");
		step(operator("add"), "1+", "1");
		step(digit("2"), "1+2", "2");
		step(equal, "1+2=", "3");
		step(operator("multiply"), "Ans*", "ANS");
		step(digit("3"), "Ans*3", "3");
		step(equal, "Ans*3=", "9");
	});

	it("stores the last result as Ans", () => {
		const state = run([
			digit("4"),
			operator("add"),
			digit("5"),
			equal,
			operator("add"),
			variable("ans"),
			equal,
		]);

		expect(currentResultText(state, 28)).toBe("18");
	});

	it("evaluates a complex expression with parentheses, percent, and powers", () => {
		expect(
			resultText([
				operator("leftParen"),
				digit("2"),
				operator("add"),
				digit("3"),
				operator("rightParen"),
				operator("multiply"),
				digit("4"),
				operator("subtract"),
				digit("5"),
				operator("square"),
				operator("mod"),
				equal,
			]),
		).toBe("19.75");
	});
});

describe("scientific operations", () => {
	it("uses degree mode for trigonometric functions by default", () => {
		expect(resultText([operator("sin"), digit("3"), digit("0"), equal])).toBe("0.5");
	});

	it("can switch to radians without changing display limits in core state", () => {
		const state = run([(state) => setAngleMode(state, "rad"), operator("cos"), digit("0"), equal]);

		expect(state.angleMode).toBe("rad");
		expect(currentResultText(state, 28)).toBe("1");
	});

	it("handles factorial, reciprocal, roots, logs, and exponents", () => {
		expect(resultText([digit("5"), operator("factorial"), equal])).toBe("120");
		expect(resultText([digit("4"), operator("reciprocal"), equal])).toBe("0.25");
		expect(resultText([digit("2"), operator("root"), digit("9"), equal])).toBe("3");
		expect(resultText([operator("log10"), digit("1"), digit("0"), digit("0"), equal])).toBe("2");
		expect(resultText([operator("pow2"), digit("1"), digit("0"), equal])).toBe("1'024");
	});

	it("evaluates fractional factorials and applies leading negative signs after factorial", () => {
		expect(
			resultText([digit("1"), decimalPoint, digit("5"), operator("factorial"), equal]),
		).toMatch(/^1\.3293/);
		expect(
			resultText([
				operator("negate"),
				digit("1"),
				decimalPoint,
				digit("5"),
				operator("factorial"),
				equal,
			]),
		).toMatch(/^-1\.3293/);
	});

	it("evaluates percent as a postfix divide-by-100 operator", () => {
		expect(resultText([digit("5"), digit("0"), operator("mod"), equal])).toBe("0.5");
		expect(
			resultText([
				digit("2"),
				digit("0"),
				digit("0"),
				operator("multiply"),
				digit("1"),
				digit("0"),
				operator("mod"),
				equal,
			]),
		).toBe("20");
	});

	it("evaluates pi constants", () => {
		let state = initialCoreState();

		state = variable("pi")(state);
		expect(currentInputText(state)).toBe("π");
		expect(currentResultText(state, 28)).toBe("π");

		state = equal(state);
		expect(currentInputText(state)).toBe("π=");
		expect(currentResultText(state, 28)).toBe("3.141592653589793238462643383");
	});

	it("evaluates EE notation as a power-of-ten operator", () => {
		const state = run([digit("3"), operator("ee"), digit("4"), equal]);

		expect(currentInputText(state)).toBe("3ee4=");
		expect(currentResultText(state, 28)).toBe("30'000");
	});

	it("fixes a Rand value at input time and evaluates it between zero and one", () => {
		const state = run([variable("random"), equal]);
		const text = currentResultText(state, 28);
		const value = Number(text.replaceAll("'", ""));

		expect(currentInputText(state)).toBe("Ran#=");
		expect(Number.isFinite(value)).toBe(true);
		expect(value).toBeGreaterThanOrEqual(0);
		expect(value).toBeLessThan(1);
	});

	it("evaluates a complex expression with trig functions and implicit closed parentheses", () => {
		expect(
			resultText([
				operator("sin"),
				operator("leftParen"),
				digit("3"),
				digit("0"),
				operator("rightParen"),
				operator("add"),
				operator("cos"),
				operator("leftParen"),
				digit("6"),
				digit("0"),
				equal,
			]),
		).toBe("1");
	});

	it("reports domain errors as display errors", () => {
		let state = initialCoreState();

		state = operator("sqrt")(state);
		expect(currentInputText(state)).toBe("√");

		state = operator("negate")(state);
		expect(currentInputText(state)).toBe("√-");
		expect(currentResultText(state, 28)).toBe("-");

		state = digit("1")(state);
		expect(currentInputText(state)).toBe("√-1");
		expect(currentResultText(state, 28)).toBe("-1");

		state = equal(state);

		expect(state.isError).toBe(true);
		expect(currentInputText(state)).toBe("√-1=");
		expect(currentResultText(state, 28)).toBe("ERROR");
	});
});

describe("derived controls and display formatting", () => {
	it("derives clear/delete/all-clear control from core state", () => {
		const empty = initialCoreState();
		const editing = run([digit("1")]);
		const displayed = run([digit("1"), operator("add"), digit("2"), equal]);
		const errored = run([digit("0"), operator("reciprocal"), equal]);

		expect(clearControl(empty)).toBe("allClear");
		expect(clearControl(editing)).toBe("delete");
		expect(clearControl(displayed)).toBe("clear");
		expect(clearControl(errored)).toBe("allClear");
	});

	it("removes the last input and clears without resetting angle mode", () => {
		const state = run([
			(state) => setAngleMode(state, "rad"),
			digit("1"),
			digit("2"),
			removeLast,
			clearEntry,
		]);

		expect(state.angleMode).toBe("rad");
		expect(currentInputText(state)).toBe("0");
		expect(clearControl(state)).toBe("allClear");
	});

	it("removes only visible input after implicit multiplication sequences", () => {
		const entered = run([digit("2"), operator("leftParen"), digit("3")]);
		const afterDigit = removeLast(entered);
		const afterParen = removeLast(afterDigit);
		const afterTwo = removeLast(afterParen);

		expect(currentInputText(entered)).toBe("2(3");
		expect(currentInputText(afterDigit)).toBe("2(");
		expect(currentInputText(afterParen)).toBe("2");
		expect(currentInputText(afterTwo)).toBe("0");
	});

	it("resets expression state while preserving angle mode", () => {
		const state = run([(state) => setAngleMode(state, "rad"), digit("9"), resetAll]);

		expect(state.angleMode).toBe("rad");
		expect(currentInputText(state)).toBe("0");
	});

	it("lets the caller choose the maximum displayed digits", () => {
		const state = run([digit("1"), operator("divide"), digit("3"), equal]);

		expect(currentResultText(state, 12)).toBe("0.33333333333");
		expect(currentResultText(state, 28)).toBe("0.333333333333333333333333333");
	});

	it("formats repeating decimals according to the caller display width", () => {
		const state = run([digit("1"), operator("divide"), digit("7"), equal]);

		expect(currentResultText(state, 12)).toBe("0.14285714286");
		expect(currentResultText(state, 28)).toBe("0.142857142857142857142857143");
	});

	it("groups the result line during numeric input but not the input line", () => {
		const state = run([digit("1"), digit("0"), digit("2"), digit("4")]);

		expect(currentInputText(state)).toBe("1024");
		expect(currentResultText(state, 28)).toBe("1'024");
	});

	it("formats large results with significant digits", () => {
		const state = run([
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			operator("multiply"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			equal,
		]);

		expect(currentResultText(state, 12)).toBe("9.99999999998E+23");
		expect(currentResultText(state, 28)).toBe("999'999'999'998'000'000'000'001");
	});

	it("formats a directly entered 20-digit integer after equals", () => {
		const state = run([
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			digit("9"),
			equal,
		]);

		expect(currentInputText(state)).toBe("99999999999999999999=");
		expect(currentResultText(state, 12)).toBe("1.00000000000E+20");
		expect(currentResultText(state, 28)).toBe("99'999'999'999'999'999'999");
	});

	it("does not format positive zero as negative zero", () => {
		expect(resultText([digit("0"), equal])).toBe("0");
	});
});

describe("input char rendering", () => {
	it("renders basic arithmetic input as character spans", () => {
		const state = run([digit("2"), operator("multiply"), digit("3")]);

		expect(currentInputChars(state)).toEqual(["2", "multiply", "3"]);
	});

	it("renders inverse trig functions with power and trailing blank", () => {
		const state = run([operator("acos")]);

		expect(currentInputChars(state)).toEqual([
			"c_small",
			"o_small",
			"s_small",
			"power",
			"super_minus_1",
			"blank",
		]);
	});

	it("renders root, exponent, variables, and equals", () => {
		expect(currentInputChars(run([digit("3"), operator("root")]))).toEqual([
			"3",
			"x_upper",
			"sqrt",
		]);
		expect(currentInputChars(run([operator("exp"), digit("2")]))).toEqual([
			"e_small",
			"power",
			"2",
		]);
		expect(currentInputChars(run([operator("pow2"), digit("3")]))).toEqual(["2", "power", "3"]);
		expect(
			currentInputChars(run([variable("ans"), operator("add"), variable("random"), equal])),
		).toEqual(["a", "n_small", "s_small", "plus", "r", "a_small", "n_small", "pound", "equals"]);
	});

	it("renders negative and minus based on token context", () => {
		expect(currentInputChars(run([operator("negate"), digit("1")]))).toEqual(["negative", "1"]);
		expect(currentInputChars(run([digit("2"), operator("subtract"), digit("1")]))).toEqual([
			"2",
			"minus",
			"1",
		]);
	});

	it("marks scientific notation and unknown number characters as invalid", () => {
		const state = insertValue(initialCoreState(), "1e+3");

		expect(currentInputChars(state)).toEqual(["1", "_unknown", "_unknown", "3"]);
	});
});

describe("result char rendering", () => {
	it("renders numbers, punctuation, signs, and scientific notation", () => {
		expect(currentResultChars("1'024.5")).toEqual(["1", "comma", "0", "2", "4", "point", "5"]);
		expect(currentResultChars("-1.00000000000E+20")).toEqual([
			"minus",
			"1",
			"point",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"0",
			"e",
			"add",
			"2",
			"0",
		]);
	});

	it("renders only uppercase ANS and uppercase ERROR specially", () => {
		expect(currentResultChars("ANS")).toEqual(["a", "n", "s"]);
		expect(currentResultChars("ERROR")).toEqual(["error"]);
		expect(currentResultChars("Ans")).toEqual(["_unknown", "_unknown", "_unknown"]);
		expect(currentResultChars("Error")).toEqual([
			"_unknown",
			"_unknown",
			"_unknown",
			"_unknown",
			"_unknown",
		]);
	});

	it("marks lowercase scientific notation, pi, and random as unknown", () => {
		expect(currentResultChars("1e+3")).toEqual(["1", "_unknown", "add", "3"]);
		expect(currentResultChars("π")).toEqual(["_unknown"]);
		expect(currentResultChars("Ran#")).toEqual(["_unknown", "_unknown", "_unknown", "_unknown"]);
	});
});

describe("memory state", () => {
	it("stores the displayed result only after the M+ action", () => {
		const core = run([digit("8"), operator("add"), digit("2"), equal]);
		const emptyMemory = initialMemoryState();

		expect(currentInputText(core)).toBe("8+2=");
		expect(currentResultText(core, 28)).toBe("10");
		expect(emptyMemory).toEqual({ hasValue: false, value: "0" });

		const afterAdd = memoryAdd(emptyMemory, currentNumericValue(core));

		expect(afterAdd).toEqual({ hasValue: true, value: "10" });
	});

	it("recalls memory with MR by inserting the stored value into the core input", () => {
		const coreAfterResult = run([digit("8"), operator("add"), digit("2"), equal]);
		const memory = memoryAdd(initialMemoryState(), currentNumericValue(coreAfterResult));
		const coreAfterClear = resetAll(coreAfterResult);
		const coreAfterRecall = insertValue(coreAfterClear, memory.value);

		expect(memory).toEqual({ hasValue: true, value: "10" });
		expect(currentInputText(coreAfterRecall)).toBe("10");
		expect(currentResultText(coreAfterRecall, 28)).toBe("10");
		expect(clearControl(coreAfterRecall)).toBe("delete");
	});

	it("keeps memory arithmetic separate from core expression state", () => {
		const coreAfterResult = run([digit("8"), operator("add"), digit("2"), equal]);
		const afterAdd = memoryAdd(initialMemoryState(), currentNumericValue(coreAfterResult));
		const coreAfterThree = digit("3")(coreAfterResult);
		const afterSubtract = memorySubtract(afterAdd, currentNumericValue(coreAfterThree));

		expect(afterAdd).toEqual({ hasValue: true, value: "10" });
		expect(currentInputText(coreAfterThree)).toBe("3");
		expect(currentResultText(coreAfterThree, 28)).toBe("3");
		expect(afterSubtract).toEqual({ hasValue: true, value: "7" });
		expect(memoryClear()).toEqual(initialMemoryState());
		expect(currentResultText(coreAfterResult, 28)).toBe("10");
	});
});
