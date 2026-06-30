import clsx from "clsx";
import classes from "./index.module.scss";
import { useTabContentRootContext } from "./TabContent/TabContentRootContext";
import { TabContentComponentEnum, TabContentKindEnum } from "./types";

export function BrowserToolbar() {
	const tabContentRootContext = useTabContentRootContext();
	return (
		<div class={classes.toolbar}>
			<div class={classes.toolbarButtonGroup}>
				<button
					type="button"
					class={clsx(classes.toolbarButton, classes.back_button)}
					onClick={() => tabContentRootContext.goBack()}
				/>
				<button
					type="button"
					class={clsx(classes.toolbarButton, classes.forward_button)}
					onClick={() => tabContentRootContext.goForward()}
				/>
				<button
					type="button"
					class={clsx(classes.toolbarButton, classes.home_button)}
					onClick={() =>
						tabContentRootContext.navigate({
							kind: TabContentKindEnum.component,
							component: TabContentComponentEnum.new_tab_page,
						})
					}
				/>
				<button
					type="button"
					class={clsx(classes.toolbarButton, classes.refresh_button)}
					onClick={() => tabContentRootContext.refresh()}
				/>
			</div>
			<div class={classes.location_bar}>
				<div class={classes.location_bar_status_icon} />
				<input
					type="search"
					placeholder="搜索或输入网址"
					value={tabContentRootContext.displayUrl()}
				/>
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
