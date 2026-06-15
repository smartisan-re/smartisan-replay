import clsx from "clsx";
import type { JSX } from "solid-js";
import resourceClasses from "../resources.module.scss";
import Sidebar from "./-components/Sidebar";
import classes from "./__root.module.scss";

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	return (
		<div class={clsx(resourceClasses.cl_main, classes.root)}>
			<div class={resourceClasses.recycler_view_nav}>
				<Sidebar />
			</div>
			{props.children}
		</div>
	);
}
