import { createSignal, type JSX } from "solid-js";
import { WindowRootContext, type WindowPosition, type WindowSize } from "./WindowRootContext.tsx";

export interface WindowRootProps {
	defaultOpen?: boolean;
	onOpenChange?: (open: boolean) => void;

	defaultSize?: WindowSize;
	onSizeChange?: (size: WindowSize) => void;

	defaultPosition?: WindowPosition;
	onPositionChange?: (position: WindowPosition) => void;

	children?: JSX.Element;
}

export function WindowRoot(props: WindowRootProps) {
	const [focused, setFocused] = createSignal<boolean>(true);

	const minInlineSize = 200;
	const minBlockSize = 200;

	const [open, setOpen] = createSignal<boolean>(props.defaultOpen ?? false);
	const onOpenChange = (next: boolean) => {
		setOpen(next);
		props.onOpenChange?.(next);
	};

	const [size, setSize] = createSignal<WindowSize>(
		props.defaultSize ?? { inline: 320, block: 240 },
	);
	const onSizeChange = (next: WindowSize) => {
		setSize(next);
		props.onSizeChange?.(next);
	};

	const [position, setPosition] = createSignal<WindowPosition>(
		props.defaultPosition ?? { x: 0, y: 0 },
	);
	const onPositionChange = (next: WindowPosition) => {
		setPosition(next);
		props.onPositionChange?.(next);
	};

	return (
		<WindowRootContext.Provider
			value={{
				open,
				onOpenChange,
				focused: focused,
				onFocusedChange: setFocused,
				size,
				onSizeChange,
				position,
				onPositionChange,
				minInlineSize,
				minBlockSize,
			}}
		>
			{props.children}
		</WindowRootContext.Provider>
	);
}
