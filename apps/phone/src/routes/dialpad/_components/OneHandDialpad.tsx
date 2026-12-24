import { type DtmfKey, playDtmfTone } from "@sos/app-phone/utils/dtmf-tone";
import clsx from "clsx";
import { createSignal, type JSX, splitProps } from "solid-js";
import DialKey from "./DialKey";
import classes from "./OneHandDialpad.module.scss";

interface OneHandDialpadProps extends JSX.HTMLAttributes<HTMLDivElement> {
	deleteButtonDisabled: boolean;
	onAppend: (digit: string) => void;
	onDelete: () => void;
	onReplaceLast: (expected: string, replacement: string) => void;
	onClear: () => void;
}

export default function OneHandDialpad(props: OneHandDialpadProps) {
	const [local, others] = splitProps(props, [
		"deleteButtonDisabled",
		"onAppend",
		"onDelete",
		"onReplaceLast",
		"onClear",
		"class",
	]);
	const [mode, setMode] = createSignal<"left" | "right">("right");

	const appendDtmfKey = (key: DtmfKey) => {
		playDtmfTone(key);
		local.onAppend(key);
	};
	const replaceLongPressedKey = (key: DtmfKey, replacement: string) => {
		playDtmfTone(key);
		local.onReplaceLast(key, replacement);
	};

	return (
		<div {...others} class={clsx(classes.dialpadRoot, local.class)} data-mode={mode()}>
			<div class={classes.dialpadViewport}>
				<div class={clsx(classes.dialpad, classes.dialpadContent)}>
					<div class={classes.dialpad_unusual_left} aria-hidden={mode() !== "right"}>
						<DialKey
							class={classes.star_left}
							label="星号"
							pressOnPointerDown
							onPress={() => appendDtmfKey("*")}
							onLongPress={() => replaceLongPressedKey("*", ",")}
						/>
						<DialKey
							class={classes.pound_left}
							label="井号"
							pressOnPointerDown
							onPress={() => appendDtmfKey("#")}
							onLongPress={() => replaceLongPressedKey("#", ";")}
						/>
						<DialKey class={classes.add_left} label="公共号码" />
						<DialKey
							class={classes.change_mode_left}
							label="拨号盘偏右侧"
							onPress={() => setMode("left")}
						/>
						<div class={classes.dialpad_left_dark} aria-hidden="true" />
					</div>

					<div class={classes.dialpad_usual}>
						<DialKey
							class={classes.one}
							label="1"
							pressOnPointerDown
							onPress={() => appendDtmfKey("1")}
						/>
						<DialKey
							class={classes.two}
							label="2 ABC"
							pressOnPointerDown
							onPress={() => appendDtmfKey("2")}
						/>
						<DialKey
							class={classes.three}
							label="3 DEF"
							pressOnPointerDown
							onPress={() => appendDtmfKey("3")}
						/>

						<DialKey
							class={classes.four}
							label="4 GHI"
							pressOnPointerDown
							onPress={() => appendDtmfKey("4")}
						/>
						<DialKey
							class={classes.five}
							label="5 JKL"
							pressOnPointerDown
							onPress={() => appendDtmfKey("5")}
						/>
						<DialKey
							class={classes.six}
							label="6 MNO"
							pressOnPointerDown
							onPress={() => appendDtmfKey("6")}
						/>

						<DialKey
							class={classes.seven}
							label="7 PQRS"
							pressOnPointerDown
							onPress={() => appendDtmfKey("7")}
						/>
						<DialKey
							class={classes.eight}
							label="8 TUV"
							pressOnPointerDown
							onPress={() => appendDtmfKey("8")}
						/>
						<DialKey
							class={classes.nine}
							label="9 WXYZ"
							pressOnPointerDown
							onPress={() => appendDtmfKey("9")}
						/>

						<DialKey class={classes.call} label="拨打电话" />
						<DialKey
							class={classes.zero}
							label="0"
							pressOnPointerDown
							onPress={() => appendDtmfKey("0")}
							onLongPress={() => replaceLongPressedKey("0", "+")}
						/>
						<DialKey
							class={classes.delete}
							label="删除按钮"
							disabled={local.deleteButtonDisabled}
							onPress={local.onDelete}
							onLongPress={local.onClear}
						/>
					</div>

					<div class={classes.dialpad_unusual_right} aria-hidden={mode() !== "left"}>
						<DialKey
							class={classes.star_right}
							label="星号"
							pressOnPointerDown
							onPress={() => appendDtmfKey("*")}
							onLongPress={() => replaceLongPressedKey("*", ",")}
						/>
						<DialKey
							class={classes.pound_right}
							label="井号"
							pressOnPointerDown
							onPress={() => appendDtmfKey("#")}
							onLongPress={() => replaceLongPressedKey("#", ";")}
						/>
						<DialKey class={classes.add_right} label="公共号码" />
						<DialKey
							class={classes.change_mode_right}
							label="拨号盘偏左侧"
							onPress={() => setMode("right")}
						/>
						<div class={classes.dialpad_right_dark} aria-hidden="true" />
					</div>
				</div>
			</div>
		</div>
	);
}
