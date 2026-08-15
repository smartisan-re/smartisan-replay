import { For, type JSX } from "solid-js";
import {
	WindowResizeHandle,
	type WindowResizeEdge,
} from "../../primitives/Window/WindowResizeHandle.tsx";
import classes from "./WindowResizer.module.scss";

const EDGES: readonly WindowResizeEdge[] = ["n", "s", "e", "w", "nw", "ne", "sw", "se"];

export interface WindowResizerProps extends JSX.HTMLAttributes<HTMLDivElement> {}

/** Smartisan-styled resize handles composed from the unstyled Window primitive. */
export function WindowResizer(props: WindowResizerProps): JSX.Element {
	return (
		<div {...props} data-window-resizer="">
			<For each={EDGES}>
				{(edge) => (
					<WindowResizeHandle
						edge={edge}
						class={`${classes.resizeHandle} ${classes[`resizeHandle${edge.toUpperCase()}`]}`}
					/>
				)}
			</For>
		</div>
	);
}

export namespace WindowResizer {
	export type Props = WindowResizerProps;
}
