import { playKeypadSound } from "@sos/app-calculator/utils/keypadSound";
import { callHandler } from "@sos/ui/utils";
import { splitProps, type ComponentProps, type JSX } from "solid-js";

interface Props extends ComponentProps<"button"> {}

export default function KeypadButton(props: Props) {
	const [local, others] = splitProps(props, ["onPointerDown"]);

	const handlePointerDown: JSX.EventHandler<HTMLButtonElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerDown)) return;
		if (event.button === 0) playKeypadSound();
	};

	return <button {...others} onPointerDown={handlePointerDown} />;
}
