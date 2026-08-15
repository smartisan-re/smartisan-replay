import { onCleanup, type JSX } from "solid-js";

export interface InternalBackdropProps {
	inert: boolean;
	cutout?: DOMRect;
	onElementChange?: (element: HTMLDivElement | undefined) => void;
}

/** Private interaction shield used by modal anchored overlays. */
export function InternalBackdrop(props: InternalBackdropProps): JSX.Element {
	const clipPath = () => {
		const rect = props.cutout;
		if (!rect) return undefined;
		return `polygon(0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,${rect.left}px ${rect.top}px,${rect.left}px ${rect.bottom}px,${rect.right}px ${rect.bottom}px,${rect.right}px ${rect.top}px,${rect.left}px ${rect.top}px)`;
	};
	onCleanup(() => {
		props.onElementChange?.(undefined);
	});

	return (
		<div
			ref={(element) => {
				props.onElementChange?.(element);
			}}
			role="presentation"
			data-overlay-internal-backdrop=""
			inert={props.inert}
			style={{
				position: "fixed",
				inset: "0",
				"user-select": "none",
				"-webkit-user-select": "none",
				"clip-path": clipPath(),
				"pointer-events": props.inert ? "none" : undefined,
			}}
		/>
	);
}
