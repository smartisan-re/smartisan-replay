import { mergeRefs } from "@solid-primitives/refs";
import clsx from "clsx";
import { createSignal, For, type JSX, splitProps } from "solid-js";
import { callHandler } from "../../utils/callHandler.ts";
import classes from "./index.module.scss";

export interface AlphabetIndexProps extends Omit<JSX.HTMLAttributes<HTMLElement>, "children"> {
	letters: readonly string[];
	onLetterSelected: (letter: string) => void;
}

/** A styled letter index with click and pointer-drag selection. */
export function AlphabetIndex(props: AlphabetIndexProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"letters",
		"onLetterSelected",
		"class",
		"ref",
		"aria-label",
		"onPointerDown",
		"onPointerMove",
		"onPointerUp",
		"onLostPointerCapture",
	]);
	const [active, setActive] = createSignal<string>();
	let pointerId: number | undefined;
	let bar!: HTMLElement;
	function selectAt(clientY: number) {
		const rect = bar.getBoundingClientRect();
		if (rect.height <= 0 || local.letters.length === 0) return;
		const index = Math.max(
			0,
			Math.min(
				local.letters.length - 1,
				Math.floor(((clientY - rect.top) / rect.height) * local.letters.length),
			),
		);
		const letter = local.letters[index]!;
		if (letter === active()) return;
		setActive(letter);
		local.onLetterSelected(letter);
	}
	return (
		<nav
			{...others}
			ref={mergeRefs((element: HTMLElement) => (bar = element), local.ref)}
			class={clsx(classes.root, local.class)}
			aria-label={local["aria-label"] ?? "按首字母跳转"}
			data-base-ui-swipe-ignore=""
			data-dragging={active() ? "" : undefined}
			onPointerDown={(event) => {
				if (callHandler(event, local.onPointerDown)) return;
				if (event.button !== 0) return;
				event.preventDefault();
				pointerId = event.pointerId;
				event.currentTarget.setPointerCapture(event.pointerId);
				selectAt(event.clientY);
			}}
			onPointerMove={(event) => {
				if (callHandler(event, local.onPointerMove)) return;
				if (event.pointerId === pointerId) selectAt(event.clientY);
			}}
			onPointerUp={(event) => {
				if (callHandler(event, local.onPointerUp)) return;
				if (event.pointerId !== pointerId) return;
				pointerId = undefined;
				event.currentTarget.releasePointerCapture(event.pointerId);
				setActive(undefined);
			}}
			onLostPointerCapture={(event) => {
				if (callHandler(event, local.onLostPointerCapture)) return;
				pointerId = undefined;
				setActive(undefined);
			}}
		>
			<For each={local.letters}>
				{(letter) => (
					<button
						type="button"
						class={classes.letter}
						aria-label={`跳转到 ${letter}`}
						data-active={active() === letter ? "" : undefined}
						onClick={() => local.onLetterSelected(letter)}
					>
						{letter}
					</button>
				)}
			</For>
		</nav>
	);
}

export namespace AlphabetIndex {
	export type Props = AlphabetIndexProps;
}
