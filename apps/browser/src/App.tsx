import clsx from "clsx";
import { For } from "solid-js";
import classes from "./App.module.scss";
import { Browser } from "./components/Browser";

export default function App() {
	return (
		<div class={clsx(classes.root)}>
			<Browser.Root>
				<Browser.TabContent.Root>
					<div class={classes.control_container}>
						<Browser.TabList>
							{(tabList) => (
								<>
									<For each={tabList}>{(tab) => <Browser.Tab tab={tab} />}</For>
									<Browser.NewTabButton />
								</>
							)}
						</Browser.TabList>
						<Browser.Toolbar />
					</div>
					<div class={classes.browserContentContainer}>
						<Browser.TabContent.Comp />
					</div>
				</Browser.TabContent.Root>
			</Browser.Root>
		</div>
	);
}
