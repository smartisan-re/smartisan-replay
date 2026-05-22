import type { Icon } from "@sos/app-app-store/utils/icon-shared.ts";
import { clsx } from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface IconItemProps extends JSX.HTMLAttributes<HTMLButtonElement> {
	icon: Icon;
}

export default function IconItem(props: IconItemProps): JSX.Element {
	const [local, others] = splitProps(props, ["icon"]);
	return (
		<button
			type="button"
			class={clsx(classes.root, local.icon.variants.length > 0 && classes.withMultipleVariants)}
			{...others}
		>
			<img class={classes.icon} src={local.icon.src} alt={local.icon.name} loading="lazy" />
			<h2 class={classes.name}>{local.icon.name}</h2>
		</button>
	);
}
