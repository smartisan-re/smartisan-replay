import { createSignal, type JSX } from "solid-js";
import { WindowRootContext, type WindowPosition, type WindowSize } from "./WindowRootContext.tsx";

export interface WindowRootProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;

	size: WindowSize;
	onSizeChange: (size: WindowSize) => void;

	position: WindowPosition;
	onPositionChange: (position: WindowPosition) => void;

	minInlineSize?: number;
	minBlockSize?: number;
	aspectRatio?: number;

	children?: JSX.Element;
}

export function WindowRoot(props: WindowRootProps) {
	const [popupElement, setPopupElement] = createSignal<HTMLElement | undefined>(undefined);

	return (
		<WindowRootContext.Provider
			value={{
				open: () => props.open,
				onOpenChange: (next) => props.onOpenChange(next),
				size: () => props.size,
				onSizeChange: (next) => props.onSizeChange(next),
				position: () => props.position,
				onPositionChange: (next) => props.onPositionChange(next),
				minInlineSize: props.minInlineSize ?? 200,
				minBlockSize: props.minBlockSize ?? 200,
				aspectRatio: () => props.aspectRatio,
				popupElement,
				setPopupElement,
			}}
		>
			{props.children}
		</WindowRootContext.Provider>
	);
}

export namespace WindowRoot {
	export type Props = WindowRootProps;
}
