import { defineRoute } from "@sos/router";
import { BlankView } from "@sos/ui";
import { createSignal, Show } from "solid-js";
import OneHandDialpad from "./_components/OneHandDialpad";
import classes from "./page.module.scss";

export const route = defineRoute("/dialpad");

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		dialpad: typeof route;
	}
}

export default function DialpadPage() {
	const [digits, setDigits] = createSignal("");

	const appendDigit = (digit: string) => {
		setDigits((current) => `${current}${digit}`);
	};

	const deleteDigit = () => {
		setDigits((current) => current.slice(0, -1));
	};
	const replaceLastCharacter = (expected: string, replacement: string) => {
		setDigits((current) =>
			current.endsWith(expected) ? `${current.slice(0, -expected.length)}${replacement}` : current,
		);
	};
	const clearDigits = () => {
		setDigits("");
	};

	return (
		<section class={classes.top} aria-label="拨号">
			<div class={classes.digits_frame} data-expanded={digits().length > 0 ? "" : undefined}>
				<input
					type="text"
					class={classes.digits}
					value={digits()}
					placeholder="输入号码"
					readOnly
					data-condensed={digits().length > 16 ? "true" : undefined}
					aria-live="polite"
				/>
			</div>

			<div class={classes.t9flipper}>
				<div class={classes.list} />
				<Show when={digits().length === 0}>
					<div class={classes.empty}>
						<BlankView.Root
							class={classes.black_view}
							imageClass={classes.empty_image}
							primaryHint="联系人推荐为空"
							secondaryHint="最近通话过的联系人将会出现在这里"
							size="small"
						/>
					</div>
				</Show>
			</div>

			<OneHandDialpad
				deleteButtonDisabled={digits().length === 0}
				onAppend={appendDigit}
				onDelete={deleteDigit}
				onReplaceLast={replaceLastCharacter}
				onClear={clearDigits}
				class={classes.dialpad}
			/>
		</section>
	);
}
