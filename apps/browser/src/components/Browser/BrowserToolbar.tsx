import clsx from "clsx";
import { useBrowserRootContext } from "./BrowserRootContext";
import classes from "./index.module.scss";

export function BrowserToolbar() {
	const browserRootContext = useBrowserRootContext();
	return (
		<div class={classes.toolbar}>
			<div class={classes.toolbarButtonGroup}>
				<button type="button" class={clsx(classes.toolbarButton, classes.back_button)} />
				<button type="button" class={clsx(classes.toolbarButton, classes.forward_button)} />
				<button type="button" class={clsx(classes.toolbarButton, classes.home_button)} />
				<button type="button" class={clsx(classes.toolbarButton, classes.refresh_button)} />
			</div>
			<div class={classes.location_bar}>
				<div class={classes.location_bar_status_icon} />
				<input type="search" placeholder="搜索或输入网址" />
				<div class={classes.smt_url_action_container}>
					{/*<button class={classes.delete_button} />*/}
				</div>
			</div>
			<div class={classes.toolbarButtonGroup}>
				<button type="button" class={clsx(classes.toolbarButton, classes.menu_button)} />
			</div>
		</div>
	);
}
