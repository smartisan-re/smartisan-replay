import clsx from "clsx";
import classes from "./index.module.scss";

export function Header() {
	return (
		<div class={classes.root}>
			<div class={classes.title_bar_start}>
				<button class={clsx(classes.title_bar_button, classes.full_window_button)}></button>
			</div>
			<div class={classes.title_bar_end}>
				<button class={clsx(classes.title_bar_button, classes.text_boom_button)}></button>
				<button class={clsx(classes.title_bar_button, classes.insert_image_button)}></button>
				<button class={clsx(classes.title_bar_button, classes.share_button)}></button>
			</div>
		</div>
	);
}
