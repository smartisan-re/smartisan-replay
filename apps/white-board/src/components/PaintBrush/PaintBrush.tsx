import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./PaintBrush.module.scss";

export type PaintBrushTool = "whiteboard" | "pencil" | "marker";

export interface PaintBrushProps extends JSX.HTMLAttributes<HTMLSpanElement> {
	tool: PaintBrushTool;
	colorIndex: number;
}

export function PaintBrush(props: PaintBrushProps) {
	const [local, others] = splitProps(props, ["class", "children", "tool", "colorIndex"]);

	return (
		<span
			{...others}
			class={clsx(classes.iv_paint_brush, local.class)}
			data-tool={local.tool}
			data-color={local.colorIndex}
		>
			{local.children}
		</span>
	);
}
