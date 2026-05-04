import { type JSX, splitProps } from "solid-js";
import type { DisplayItem, IconEntry } from "@/utils/icon-shared.ts";
import classes from "./index.module.scss";

interface IconItemProps extends JSX.HTMLAttributes<HTMLButtonElement> {
	variant: "default" | "icon-only";
	icon: DisplayItem;
}

export default function IconItem(props: IconItemProps): JSX.Element {
	const [local, others] = splitProps(props, ["icon"]);
	return (
		<button type="button" class={classes.root} {...others}>
			<img
				class={classes.icon}
				src={local.icon.src}
				alt={local.icon.name}
				title={local.icon.title}
				loading="lazy"
			/>
			<h2 class={classes.name}>{local.icon.name}</h2>
		</button>
	);
}
