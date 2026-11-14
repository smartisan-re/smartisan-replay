import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { callHandler } from "../../utils/callHandler.ts";
import { createForwardedProps } from "../Window/createForwardedProps.ts";

export type SearchBarInputProps = JSX.InputHTMLAttributes<HTMLInputElement>;
export type SearchBarClearButtonProps = Omit<
	JSX.ButtonHTMLAttributes<HTMLButtonElement>,
	"children"
>;

export interface SearchBarProps extends Omit<JSX.HTMLAttributes<HTMLDivElement>, "children"> {
	disabled?: boolean;
	inputProps?: SearchBarInputProps;
	clearButtonProps?: SearchBarClearButtonProps;
}

/** Shared input and clear behavior; each search bar owns its markup and appearance. */
export function createSearchBar(props: SearchBarProps) {
	const [local, rootProps] = splitProps(props, ["disabled", "inputProps", "clearButtonProps"]);
	const inputProps = createForwardedProps(() => local.inputProps ?? {});
	const clearButtonProps = createForwardedProps(() => local.clearButtonProps ?? {});
	const inputDisabled = () => Boolean(local.disabled || inputProps.disabled);
	let input!: HTMLInputElement;
	const inputRef = mergeRefs((element: HTMLInputElement) => (input = element), inputProps.ref);
	const onClearButtonPointerDown: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		if (callHandler(event, clearButtonProps.onPointerDown)) return;
		event.preventDefault();
	};
	const onClearButtonClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (callHandler(event, clearButtonProps.onClick)) return;
		input.focus({ preventScroll: true });
	};

	return {
		rootProps,
		inputProps: mergeProps(
			{
				type: "search",
				"aria-label": "搜索",
				placeholder: "搜索",
			} satisfies SearchBarInputProps,
			inputProps,
			{
				ref: inputRef,
				get disabled() {
					return inputDisabled();
				},
			},
		),
		clearButtonProps: mergeProps(
			{
				type: "button",
				"aria-label": "清除",
			} satisfies SearchBarClearButtonProps,
			clearButtonProps,
			{
				get disabled() {
					return Boolean(
						inputDisabled() ||
						inputProps.readOnly ||
						inputProps.readonly ||
						clearButtonProps.disabled,
					);
				},
				onPointerDown: onClearButtonPointerDown,
				onClick: onClearButtonClick,
			},
		),
	};
}
