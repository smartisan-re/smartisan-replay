import { createIframeTabContent, createNewTabContent } from "./browser-routes";
import { useBrowserRootContext } from "./BrowserRootContext";
import classes from "./index.module.scss";

export function BrowserNewTabButton() {
	const browserRootContext = useBrowserRootContext();
	return (
		<button
			type="button"
			class={classes.newTabButton}
			onClick={() => browserRootContext.createTab(createNewTabContent())}
			aria-label="新标签页"
		/>
	);
}
