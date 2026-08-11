import { prepareKeypadSound, releaseKeypadSound } from "@sos/app-calculator/utils/keypadSound";
import { createMemo, createSignal, Match, onCleanup, onMount, Switch } from "solid-js";
import classes from "./App.module.scss";
import KeypadButton from "./components/KeypadButton";
import {
	clearControl,
	clearEntry,
	currentInputChars,
	currentNumericValue,
	currentResultChars,
	currentResultText,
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
	type OperatorKey,
} from "./logic";

type Props = {
	maxDigits?: 12 | 28;
};

export default function App(props: Props = {}) {
	onMount(prepareKeypadSound);
	onCleanup(releaseKeypadSound);

	const [maxDigits, setMaxDigits] = createSignal<12 | 28>(props.maxDigits === 12 ? 12 : 28);
	const [core, setCore] = createSignal(initialCoreState());
	const [memory, setMemory] = createSignal(initialMemoryState());
	const [secondMode, setSecondMode] = createSignal(false);
	const clearMode = createMemo(() => clearControl(core()));
	const inputChars = createMemo(() => currentInputChars(core()));
	const resultText = createMemo(() => currentResultText(core(), maxDigits()));
	const resultChars = createMemo(() => currentResultChars(resultText()));
	const actualResultText = createMemo(() =>
		core().isError ? "ERROR" : toPlainDecimalText(currentNumericValue(core())),
	);

	const digit = (value: string) => setCore((state) => inputDigit(state, value));
	const operator = (key: OperatorKey) => setCore((state) => useOperator(state, key));
	const variable = (name: "ans" | "pi" | "random") =>
		setCore((state) => insertVariable(state, name));
	const recallMemory = () => {
		const currentMemory = memory();
		if (currentMemory.hasValue) setCore((state) => insertValue(state, currentMemory.value));
	};

	return (
		<div class={classes.root}>
			<div class={classes.top}>
				<div class={classes.debug}>
					<table class={classes.debugInfoTable} hidden>
						<tbody>
							<tr>
								<th>Rad/Deg</th>
								<td>{core().angleMode}</td>
							</tr>
							<tr>
								<th>M</th>
								<td>{memory().hasValue ? memory().value : "empty"}</td>
							</tr>
							<tr>
								<th>最大显示位数</th>
								<td>
									<select
										value={maxDigits()}
										onInput={(event) => setMaxDigits(event.currentTarget.value === "12" ? 12 : 28)}
									>
										<option value={12}>12</option>
										<option value={28}>28</option>
									</select>
								</td>
							</tr>
							<tr>
								<th>当前结果实际值</th>
								<td>{actualResultText()}</td>
							</tr>
							<tr>
								<th>当前结果显示值</th>
								<td>{resultText()}</td>
							</tr>
						</tbody>
					</table>
				</div>
				<div class={classes.show_input}>
					{inputChars().map((char) => (
						<span data-char={char} />
					))}
				</div>
				<div class={classes.show_result}>
					{resultChars().map((char) => (
						<span data-char={char} />
					))}
				</div>
				<div class={classes.rad_deg} />
			</div>
			<div class={classes.bottom}>
				<div class={classes.basicFunction}>
					<KeypadButton
						type="button"
						aria-label="清除储存的数据"
						class={classes.mc}
						onClick={() => setMemory(memoryClear())}
					/>
					<KeypadButton
						type="button"
						aria-label="计算结果并加上已经储存的数字"
						class={classes.madd}
						onClick={() => setMemory((state) => memoryAdd(state, currentNumericValue(core())))}
					/>
					<KeypadButton
						type="button"
						aria-label="计算结果并用已储存的数字减去现在的结果"
						class={classes.mminus}
						onClick={() => setMemory((state) => memorySubtract(state, currentNumericValue(core())))}
					/>
					<KeypadButton
						type="button"
						aria-label="读取存储的数据"
						class={classes.mr}
						data-active={memory().hasValue}
						onClick={recallMemory}
					/>

					<Switch>
						<Match when={clearMode() === "delete"}>
							<KeypadButton
								type="button"
								aria-label="删除"
								class={classes.del}
								onClick={() => setCore(removeLast)}
							/>
						</Match>
						<Match when={clearMode() === "clear"}>
							<KeypadButton
								type="button"
								aria-label="清除"
								class={classes.c}
								onClick={() => setCore(clearEntry)}
							/>
						</Match>
						<Match when={clearMode() === "allClear"}>
							<KeypadButton
								type="button"
								aria-label="全部清除"
								class={classes.ac}
								onClick={() => setCore(resetAll)}
							/>
						</Match>
					</Switch>

					<KeypadButton
						type="button"
						aria-label="正数负数"
						class={classes.neg}
						onClick={() => operator("negate")}
					/>
					<KeypadButton
						type="button"
						aria-label="除"
						class={classes.div}
						onClick={() => operator("divide")}
					/>
					<KeypadButton
						type="button"
						aria-label="乘"
						class={classes.mul}
						onClick={() => operator("multiply")}
					/>

					<KeypadButton
						type="button"
						aria-label="七"
						class={classes.digit7}
						onClick={() => digit("7")}
					/>
					<KeypadButton
						type="button"
						aria-label="八"
						class={classes.digit8}
						onClick={() => digit("8")}
					/>
					<KeypadButton
						type="button"
						aria-label="九"
						class={classes.digit9}
						onClick={() => digit("9")}
					/>
					<KeypadButton
						type="button"
						aria-label="减"
						class={classes.minus}
						onClick={() => operator("subtract")}
					/>

					<KeypadButton
						type="button"
						aria-label="四"
						class={classes.digit4}
						onClick={() => digit("4")}
					/>
					<KeypadButton
						type="button"
						aria-label="五"
						class={classes.digit5}
						onClick={() => digit("5")}
					/>
					<KeypadButton
						type="button"
						aria-label="六"
						class={classes.digit6}
						onClick={() => digit("6")}
					/>
					<KeypadButton
						type="button"
						aria-label="加"
						class={classes.add}
						onClick={() => operator("add")}
					/>

					<KeypadButton
						type="button"
						aria-label="一"
						class={classes.digit1}
						onClick={() => digit("1")}
					/>
					<KeypadButton
						type="button"
						aria-label="二"
						class={classes.digit2}
						onClick={() => digit("2")}
					/>
					<KeypadButton
						type="button"
						aria-label="三"
						class={classes.digit3}
						onClick={() => digit("3")}
					/>
					<KeypadButton
						type="button"
						aria-label="等于"
						class={classes.equal}
						onClick={() => setCore(evaluate)}
					/>

					<KeypadButton
						type="button"
						aria-label="零"
						class={classes.digit0}
						onClick={() => digit("0")}
					/>
					<KeypadButton
						type="button"
						aria-label="小数点"
						class={classes.dot}
						onClick={() => setCore(inputDecimalPoint)}
					/>
				</div>

				<div class={classes.extendFunction}>
					<KeypadButton
						type="button"
						aria-label="替代三角函数"
						class={classes.second}
						data-active={secondMode()}
						onClick={() => setSecondMode((value) => !value)}
					/>
					<KeypadButton
						type="button"
						aria-label="左括号"
						class={classes.leftparen}
						onClick={() => operator("leftParen")}
					/>
					<KeypadButton
						type="button"
						aria-label="右括号"
						class={classes.rightparen}
						onClick={() => operator("rightParen")}
					/>
					<KeypadButton
						type="button"
						aria-label="百分号"
						class={classes.mod}
						onClick={() => operator("mod")}
					/>

					<KeypadButton
						type="button"
						aria-label="倒数"
						class={classes.reci}
						onClick={() => operator("reciprocal")}
					/>
					<KeypadButton
						type="button"
						aria-label="平方"
						class={classes.x2}
						onClick={() => operator("square")}
					/>
					<KeypadButton
						type="button"
						aria-label="立方"
						class={classes.x3}
						onClick={() => operator("cube")}
					/>
					<KeypadButton
						type="button"
						aria-label="乘幂"
						class={classes.yx}
						onClick={() => operator("power")}
					/>

					<KeypadButton
						type="button"
						aria-label="阶乘"
						class={classes.fac}
						onClick={() => operator("factorial")}
					/>
					<KeypadButton
						type="button"
						aria-label="平方根"
						class={classes.sqrt}
						onClick={() => operator("sqrt")}
					/>
					<KeypadButton
						type="button"
						aria-label="根"
						class={classes.x_sqrt_y}
						onClick={() => operator("root")}
					/>
					<KeypadButton
						type="button"
						aria-label="对数"
						class={classes.log}
						onClick={() => operator("log10")}
					/>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="正弦"
								class={classes.sin}
								onClick={() => operator("sin")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反正弦"
								class={classes.sin_reci}
								onClick={() => operator("asin")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="余弦"
								class={classes.cos}
								onClick={() => operator("cos")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反余弦"
								class={classes.cos_reci}
								onClick={() => operator("acos")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="正切"
								class={classes.tan}
								onClick={() => operator("tan")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反正切"
								class={classes.tan_reci}
								onClick={() => operator("atan")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="自然对数"
								class={classes.ln}
								onClick={() => operator("ln")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="以二为底的对数"
								class={classes.log2x}
								onClick={() => operator("log2")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="双曲正弦"
								class={classes.sinh}
								onClick={() => operator("sinh")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反双曲正弦"
								class={classes.sinh_reci}
								onClick={() => operator("asinh")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="双曲余弦"
								class={classes.cosh}
								onClick={() => operator("cosh")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反双曲余弦"
								class={classes.cosh_reci}
								onClick={() => operator("acosh")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="双曲正切"
								class={classes.tanh}
								onClick={() => operator("tanh")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="反双曲正切"
								class={classes.tanh_reci}
								onClick={() => operator("atanh")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={!secondMode()}>
							<KeypadButton
								type="button"
								aria-label="指数"
								class={classes.ex}
								onClick={() => operator("exp")}
							/>
						</Match>
						<Match when={secondMode()}>
							<KeypadButton
								type="button"
								aria-label="二的次方"
								class={classes.twoc}
								onClick={() => operator("pow2")}
							/>
						</Match>
					</Switch>

					<Switch>
						<Match when={core().angleMode === "deg"}>
							<KeypadButton
								type="button"
								aria-label="弧度"
								class={classes.rad}
								onClick={() => setCore((state) => setAngleMode(state, "rad"))}
							/>
						</Match>
						<Match when={core().angleMode === "rad"}>
							<KeypadButton
								type="button"
								aria-label="度"
								class={classes.deg}
								onClick={() => setCore((state) => setAngleMode(state, "deg"))}
							/>
						</Match>
					</Switch>
					<KeypadButton
						type="button"
						aria-label="圆周率"
						class={classes.pi}
						onClick={() => variable("pi")}
					/>
					<KeypadButton
						type="button"
						aria-label="EE"
						class={classes.ee}
						onClick={() => operator("ee")}
					/>
					<KeypadButton
						type="button"
						aria-label="随机数"
						class={classes.rand}
						onClick={() => variable("random")}
					/>
				</div>
			</div>
		</div>
	);
}

function toPlainDecimalText(value: string) {
	if (!/[eE]/.test(value)) return value;

	const [coefficient = "", exponent = "0"] = value.split(/[eE]/);
	const exponentValue = Number(exponent);
	if (!Number.isInteger(exponentValue)) return value;

	const sign = coefficient.startsWith("-") ? "-" : "";
	const unsignedCoefficient = sign ? coefficient.slice(1) : coefficient;
	const [integerPart = "0", fractionPart = ""] = unsignedCoefficient.split(".");
	const digits = `${integerPart}${fractionPart}`;
	const decimalIndex = integerPart.length + exponentValue;

	if (decimalIndex <= 0) return `${sign}0.${"0".repeat(-decimalIndex)}${digits}`;
	if (decimalIndex >= digits.length)
		return `${sign}${digits}${"0".repeat(decimalIndex - digits.length)}`;

	return `${sign}${digits.slice(0, decimalIndex)}.${digits.slice(decimalIndex)}`;
}
