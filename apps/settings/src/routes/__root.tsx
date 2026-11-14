import { TabletColumnsLayout } from "@sos/ui";
import { createSignal, type JSX } from "solid-js";
import SideNav from "./-components/SideNav";
import classes from "./__root.module.scss";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	const [query, setQuery] = createSignal("");

	return (
		<TabletColumnsLayout.Root class={classes.root}>
			<TabletColumnsLayout.FirstColumn class={classes.first_column}>
				<TabletColumnsLayout.SearchBar.Root
					inputProps={{
						value: query(),
						onInput: (event) => setQuery(event.currentTarget.value),
					}}
					clearButtonProps={{ onClick: () => setQuery("") }}
				/>
				<SideNav />
			</TabletColumnsLayout.FirstColumn>

			<TabletColumnsLayout.FirstDivider />

			<TabletColumnsLayout.ThirdColumn>{props.children}</TabletColumnsLayout.ThirdColumn>
		</TabletColumnsLayout.Root>
	);
}
