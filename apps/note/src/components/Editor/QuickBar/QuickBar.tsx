import clsx from "clsx";
import classes from "./QuickBar.module.scss";

export function QuickBar() {
	return (
		<div class={clsx(classes.root)}>
			<div class={clsx(classes.format_toggle_group)}>
				<button class={clsx(classes.format_toggle, classes.title_toggle)}></button>
				<button class={clsx(classes.format_toggle, classes.center_toggle)}></button>
				<button class={clsx(classes.format_toggle, classes.list_toggle)}></button>
				<button class={clsx(classes.format_toggle, classes.bold_toggle)}></button>
				<button class={clsx(classes.format_toggle, classes.quote_toggle)}></button>
				<button class={clsx(classes.format_toggle, classes.gtasks_toggle)}></button>
			</div>
		</div>
	);
}
