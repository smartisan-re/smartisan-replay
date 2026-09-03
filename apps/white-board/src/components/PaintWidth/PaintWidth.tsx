import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./PaintWidth.module.scss";

export interface PaintWidthProps extends JSX.HTMLAttributes<HTMLSpanElement> {
	colorIndex: number;
	widthIndex: number;
}

export function PaintWidth(props: PaintWidthProps) {
	const [local, others] = splitProps(props, ["class", "children", "colorIndex", "widthIndex"]);

	return (
		<span
			{...others}
			class={clsx(classes.iv_paint_width, local.class)}
			data-color={local.colorIndex}
			data-width={local.widthIndex}
		>
			{local.children}
		</span>
	);
}
