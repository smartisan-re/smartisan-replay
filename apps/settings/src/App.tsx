import SearchBar from "@sos/app-settings/components/SearchBar";
import { Popup } from "@sos/ui";
import clsx from "clsx";
import classes from "./App.module.scss";
import resourceClasses from "./resources.module.scss";

export default function App() {
	return (
		<div class={clsx(resourceClasses.tablet_columns_layout, classes.root)}>
			<div class={resourceClasses.first_column}>
				<div class={resourceClasses.search_bar}>
					<SearchBar />
				</div>
			</div>
			<div class={resourceClasses.third_column}>
				{(["default", "red", "orange", "green", "purple", "share", "time"] as const).map(
					(variant) => (
						<>
							<Popup.Root variant={variant}>
								<Popup.Content></Popup.Content>
								<Popup.Arrow />
							</Popup.Root>

							<Popup.Root variant={variant} side={"inline-end"}>
								<Popup.Content></Popup.Content>
								<Popup.Arrow />
							</Popup.Root>
						</>
					),
				)}
			</div>
		</div>
	);
}
