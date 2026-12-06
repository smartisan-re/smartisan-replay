import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index853.module.scss";

interface DockIconProps extends JSX.HTMLAttributes<HTMLButtonElement> {
	dotCount?: number;
}

export function DockIcon(props: DockIconProps) {
	const [local, others] = splitProps(props, ["dotCount", "class", "children"]);
	const dots = () => Array.from({ length: local.dotCount ?? 0 });

	return (
		<button
			type="button"
			class={clsx(classes.layout__desktop_quick_item_view, local.class)}
			{...others}
		>
			<div class={classes.itemContent}>
				{local.children}
				<div class={classes.app_dot_container} aria-hidden="true">
					<For each={dots()}>{() => <div class={classes.app_dot} />}</For>
				</div>
			</div>
		</button>
	);
}
