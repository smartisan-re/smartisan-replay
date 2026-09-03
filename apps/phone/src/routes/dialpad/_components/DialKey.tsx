import { For, type JSX, onCleanup } from "solid-js";

const PAINTING_SLICES = Array.from({ length: 5 });
const LONG_PRESS_DELAY_MS = 500;

type PointerHandler = JSX.EventHandler<HTMLButtonElement, PointerEvent>;

interface DialKeyProps {
	class?: string;
	label: string;
	disabled?: boolean;
	onPress?: () => void;
	onLongPress?: () => void;
	pressOnPointerDown?: boolean;
}

export default function DialKey(props: DialKeyProps) {
	let activePointerId: number | undefined;
	let longPressTimer: number | undefined;
	let longPressTriggered = false;

	const clearLongPressTimer = () => {
		if (longPressTimer === undefined) return;
		window.clearTimeout(longPressTimer);
		longPressTimer = undefined;
	};

	const handlePointerDown: PointerHandler = (event) => {
		if (event.button !== 0 || !event.isPrimary || props.disabled) return;

		activePointerId = event.pointerId;
		longPressTriggered = false;
		event.currentTarget.setPointerCapture(event.pointerId);

		if (props.pressOnPointerDown) props.onPress?.();
		if (props.onLongPress) {
			longPressTimer = window.setTimeout(() => {
				longPressTimer = undefined;
				longPressTriggered = true;
				props.onLongPress?.();
			}, LONG_PRESS_DELAY_MS);
		}
	};

	const finishPointer = (event: Parameters<PointerHandler>[0], canceled: boolean) => {
		if (activePointerId !== event.pointerId) return;
		clearLongPressTimer();
		activePointerId = undefined;

		if (event.currentTarget.hasPointerCapture(event.pointerId)) {
			event.currentTarget.releasePointerCapture(event.pointerId);
		}
		if (canceled) longPressTriggered = false;
	};

	const handlePointerUp: PointerHandler = (event) => finishPointer(event, false);
	const handlePointerCancel: PointerHandler = (event) => finishPointer(event, true);

	onCleanup(clearLongPressTimer);

	return (
		<button
			type="button"
			class={props.class}
			aria-label={props.label}
			disabled={props.disabled}
			onPointerDown={handlePointerDown}
			onPointerUp={handlePointerUp}
			onPointerCancel={handlePointerCancel}
			onLostPointerCapture={handlePointerCancel}
			onContextMenu={(event) => props.onLongPress && event.preventDefault()}
			onClick={(event) => {
				if (event.detail !== 0 && (props.pressOnPointerDown || longPressTriggered)) {
					longPressTriggered = false;
					return;
				}
				props.onPress?.();
			}}
		>
			<For each={PAINTING_SLICES}>{() => <div aria-hidden="true" />}</For>
		</button>
	);
}
