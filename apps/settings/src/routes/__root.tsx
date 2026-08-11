import { TabletColumnsLayout } from "@sos/ui";
import type { JSX } from "solid-js";
import SideNav from "./-components/SideNav";
import classes from "./__root.module.scss";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	return (
		<TabletColumnsLayout.Root class={classes.root}>
			<TabletColumnsLayout.FirstColumn class={classes.first_column}>
				<TabletColumnsLayout.SearchBar.Root></TabletColumnsLayout.SearchBar.Root>
				<SideNav />
			</TabletColumnsLayout.FirstColumn>

			<TabletColumnsLayout.FirstDivider />

			<TabletColumnsLayout.ThirdColumn>{props.children}</TabletColumnsLayout.ThirdColumn>
		</TabletColumnsLayout.Root>
	);
}
