import clsx from "clsx";
import { type JSX, mergeProps, splitProps } from "solid-js";
import { callHandler } from "../../utils/callHandler.ts";
import { createForwardedProps } from "../Window/createForwardedProps.ts";
import classes from "./index.module.scss";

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

/** A complete, styled Smartisan search field. */
export function SearchBar(props: SearchBarProps): JSX.Element {
	const merged = mergeProps(
		{
			inputProps: {} as NonNullable<SearchBarProps["inputProps"]>,
			clearButtonProps: {} as NonNullable<SearchBarProps["clearButtonProps"]>,
		},
		props,
	);
	const [local, rootProps] = splitProps(merged, [
		"class",
		"disabled",
		"inputProps",
		"clearButtonProps",
	]);
	const inputProps = createForwardedProps(() => local.inputProps);
	const clearButtonProps = createForwardedProps(() => local.clearButtonProps);
	const [inputLocal, inputOthers] = splitProps(inputProps, [
		"aria-label",
		"class",
		"disabled",
		"type",
		"placeholder",
	]);
	const [clearButtonLocal, clearButtonOthers] = splitProps(clearButtonProps, [
		"aria-label",
		"class",
		"disabled",
		"onPointerDown",
		"type",
	]);
	const inputDisabled = () => Boolean(local.disabled || inputLocal.disabled);
	const clearButtonDisabled = () => Boolean(local.disabled || clearButtonLocal.disabled);
	const onClearButtonPointerDown: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		callHandler(event, clearButtonLocal.onPointerDown);
		event.preventDefault();
	};

	return (
		<div
			{...rootProps}
			class={clsx(classes.search_bar_edit_layout, local.class)}
			data-disabled={inputDisabled() ? "" : undefined}
		>
			<input
				{...inputOthers}
				type={inputLocal.type ?? "search"}
				aria-label={inputLocal["aria-label"] ?? "搜索"}
				placeholder={inputLocal.placeholder ?? ""}
				class={clsx(classes.search_bar_edit_text, inputLocal.class)}
				disabled={inputDisabled()}
			/>
			<button
				{...clearButtonOthers}
				type={clearButtonLocal.type ?? "button"}
				aria-label={clearButtonLocal["aria-label"] ?? "清除"}
				class={clsx(classes.search_bar_clear_text, clearButtonLocal.class)}
				disabled={clearButtonDisabled()}
				onPointerDown={onClearButtonPointerDown}
			/>
		</div>
	);
}

export namespace SearchBar {
	export type Props = SearchBarProps;
	export type InputProps = SearchBarInputProps;
	export type ClearButtonProps = SearchBarClearButtonProps;
}
