import { mergeRefs } from "@solid-primitives/refs";
import { createMemo, createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import {
	type PaginationItemRegistration,
	usePaginationListContext,
} from "./PaginationListContext.tsx";
import { usePaginationRootContext } from "./PaginationRootContext.tsx";

type PaginationItemBaseProps = Omit<
	useRender.ComponentProps<"button">,
	"role" | "tabIndex" | "aria-checked"
>;

export interface PaginationItemProps extends PaginationItemBaseProps {
	/** The exact page value requested when this Item is activated. */
	value: string;
}

/** A radio-like page choice managed as one keyboard tab stop by its List. */
export function PaginationItem(props: PaginationItemProps): JSX.Element {
	const context = usePaginationRootContext();
	const list = usePaginationListContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"value",
		"disabled",
		"aria-current",
		"aria-disabled",
		"data-current",
		"data-disabled",
		"onClick",
	]);
	const current = createMemo(() => context.value() === local.value);
	const disabled = createMemo(() => context.disabled() || (local.disabled ?? false));
	let unregisterItem: (() => void) | undefined;
	const [registration, setRegistration] = createSignal<PaginationItemRegistration>();
	onCleanup(() => unregisterItem?.());

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (list.consumeClickSuppression()) event.preventDefault();
		if (disabled()) {
			event.preventDefault();
			return;
		}
		if (callHandler(event, local.onClick)) return;
		context.setValue(local.value);
	};

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLButtonElement) => {
			unregisterItem?.();
			const item = {
				element,
				value: () => local.value,
				disabled,
			};
			setRegistration(item);
			unregisterItem = list.registerItem(item);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			role: "radio" as const,
			get tabIndex() {
				const item = registration();
				return item && list.isTabStop(item) ? 0 : -1;
			},
			get disabled() {
				return disabled();
			},
			get ["aria-current"]() {
				return local["aria-current"];
			},
			get ["aria-checked"]() {
				return current();
			},
			get ["aria-disabled"]() {
				return disabled() || undefined;
			},
			get ["data-current"]() {
				return current() ? "" : undefined;
			},
			get ["data-disabled"]() {
				return disabled() ? "" : undefined;
			},
			onClick: handleClick,
		}),
	});

	return <>{element()}</>;
}

export namespace PaginationItem {
	export type Props = PaginationItemProps;
}
