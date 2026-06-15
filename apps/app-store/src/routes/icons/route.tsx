import { useLocation } from "@solidjs/router";
import clsx from "clsx";
import { type JSX, Show, Suspense } from "solid-js";
import ContainerLoader from "../-components/ContainerLoader";
import resourceClasses from "../../resources.module.scss";
import classes from "./route.module.scss";

interface IconsLayoutProps {
	children?: JSX.Element;
}

export default function IconsLayout(props: IconsLayoutProps) {
	const location = useLocation();
	return (
		<div class={clsx(resourceClasses.fl_container, classes.panel)}>
			<div class={resourceClasses.toolbar}>Smartisan 图标</div>
			<div class={classes.panelContent}>
				<Show when={location.pathname.split("/").slice(0, 3).join("/")} keyed>
					<Suspense fallback={<ContainerLoader />}>{props.children}</Suspense>
				</Show>
			</div>
		</div>
	);
}
