import type { Icon } from "@sos/app-app-store/utils/icon-shared.ts";
import { getIconShadow } from "@sos/packages-icons/shadows";
import { clsx } from "clsx";
import { type JSX, Show, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface IconItemProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
	icon: Icon;
	iconOnly?: boolean;
}

export default function IconItem(props: IconItemProps): JSX.Element {
	const [local, others] = splitProps(props, ["icon", "iconOnly", "class"]);
	return (
		<button
			type="button"
			class={clsx(classes.root, local.class)}
			data-icon-only={local.iconOnly ? "" : undefined}
			title={local.iconOnly ? local.icon.name : undefined}
			{...others}
		>
			<span class={classes.icon} style={getIconShadow(local.icon.path)}>
				<img src={local.icon.src} alt={local.iconOnly ? local.icon.name : ""} loading="lazy" />
			</span>
			<Show when={!local.iconOnly}>
				<span
					class={clsx(classes.name, local.icon.variants.length > 0 && classes.withMultipleVariants)}
				>
					{local.icon.name}
				</span>
			</Show>
		</button>
	);
}
