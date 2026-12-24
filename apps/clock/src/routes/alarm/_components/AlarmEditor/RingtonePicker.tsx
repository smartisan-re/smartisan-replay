import { alarms, type Ringtone } from "@sos/media";
import { ListContentItemCheck, TitleBar } from "@sos/ui";
import { createEffect, For, onCleanup, onMount } from "solid-js";
import { playRingtone } from "../../../../utils/ringtone";
import classes from "./RingtonePicker.module.scss";

interface RingtonePickerProps {
	open: boolean;
	value: Ringtone;
	onValueChange: (ringtone: Ringtone) => void;
	onBack: () => void;
}

export default function RingtonePicker(props: RingtonePickerProps) {
	let stopPreview: (() => void) | undefined;
	let backButton!: HTMLButtonElement;
	function selectRingtone(ringtone: Ringtone) {
		stopPreview?.();
		props.onValueChange(ringtone);
		stopPreview = playRingtone(ringtone.url);
	}
	createEffect(() => {
		if (!props.open) stopPreview?.();
	});
	onMount(() => backButton.focus({ preventScroll: true }));
	onCleanup(() => stopPreview?.());

	return (
		<div class={classes.root}>
			<TitleBar
				title="铃声"
				startSection={
					<button
						ref={(element) => (backButton = element)}
						type="button"
						class={classes.back}
						aria-label="返回"
						onClick={props.onBack}
					/>
				}
			/>
			<div class={classes.list} role="group" aria-label="铃声">
				<For each={alarms}>
					{(ringtone) => (
						<ListContentItemCheck
							type="button"
							class={classes.item}
							checked={props.value.id === ringtone.id}
							aria-pressed={props.value.id === ringtone.id}
							defaultContent={{ title: ringtone.name }}
							onClick={() => selectRingtone(ringtone)}
						/>
					)}
				</For>
			</div>
		</div>
	);
}
