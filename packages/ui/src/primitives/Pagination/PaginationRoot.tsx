import { createMemo, type JSX } from "solid-js";
import {
	PaginationRootContext,
	type PaginationRootContextValue,
} from "./PaginationRootContext.tsx";

export interface PaginationRootProps {
	/** The value of the currently displayed page. */
	value?: string;
	/** Called when an Item requests an exact page value. */
	onValueChange?: (value: string) => void;
	disabled?: boolean;
	children?: JSX.Element;
}

/** Groups pagination parts without rendering an element or inferring page order. */
export function PaginationRoot(props: PaginationRootProps): JSX.Element {
	const value = createMemo(() => props.value);
	const disabled = createMemo(() => props.disabled ?? false);

	const setValue: PaginationRootContextValue["setValue"] = (nextValue) => {
		if (disabled() || nextValue === value()) return;
		props.onValueChange?.(nextValue);
	};

	return (
		<PaginationRootContext.Provider value={{ value, disabled, setValue }}>
			{props.children}
		</PaginationRootContext.Provider>
	);
}

export namespace PaginationRoot {
	export type Props = PaginationRootProps;
}
