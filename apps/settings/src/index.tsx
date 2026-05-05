import SearchBar from "@sos/app-settings/components/SearchBar";
import clsx from "clsx";
import classes from "./index.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	return (
		<div class={clsx(resourceClasses.tablet_columns_layout, classes.root)}>
			<div class={resourceClasses.first_column}>
				<div class={resourceClasses.search_bar}>
					<SearchBar />
				</div>
			</div>
			<div class={resourceClasses.third_column}>Settings</div>
		</div>
	);
}
