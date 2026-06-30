import SearchBar from "@sos/app-app-store/routes/-components/SearchBar";
import type { JSX } from "solid-js";
import { AppLayout } from "./-components/AppLayout";
import SideNav from "./-components/SideNav";
import classes from "./__root.module.scss";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	return (
		<AppLayout.Root class={classes.root}>
			<AppLayout.Aside>
				<AppLayout.AsideHeader>
					<SearchBar />
				</AppLayout.AsideHeader>
				<SideNav />
			</AppLayout.Aside>
			{props.children}
		</AppLayout.Root>
	);
}
