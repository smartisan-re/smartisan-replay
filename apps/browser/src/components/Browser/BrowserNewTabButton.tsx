import { DEFAULT_NEW_TAB_CONTENT } from "../../utils/localComponents";
import { useBrowserRootContext } from "./BrowserRootContext";
import classes from "./index.module.scss";

export function BrowserNewTabButton() {
	const browserRootContext = useBrowserRootContext();
	return (
		<button
			type="button"
			class={classes.newTabButton}
			onClick={() => browserRootContext.createTab(DEFAULT_NEW_TAB_CONTENT)}
			aria-label="新标签页"
		/>
	);
}
