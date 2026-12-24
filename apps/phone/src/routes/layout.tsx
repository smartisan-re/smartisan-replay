import type { JSX } from "solid-js";
import BottomNavigation from "./_components/BottomNavigation";
import classes from "./layout.module.scss";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	return (
		<div class={classes.root}>
			<BottomNavigation class={classes.bottom_bar} />
			<main class={classes.dialtact_frame}>{props.children}</main>
		</div>
	);
}
