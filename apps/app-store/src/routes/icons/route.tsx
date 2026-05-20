import { useIsRouting } from "@solidjs/router";
import clsx from "clsx";
import { type JSX, Show, Suspense } from "solid-js";
import ContainerLoader from "../-components/ContainerLoader";
import resourceClasses from "../../resources.module.scss";
import classes from "./route.module.scss";

interface IconsLayoutProps {
	children?: JSX.Element;
}

export default function IconsLayout(props: IconsLayoutProps) {
	const isRouting = useIsRouting();
	return (
		<div class={clsx(resourceClasses.fl_container, classes.panel)}>
			<div class={resourceClasses.toolbar}>Smartisan 图标</div>
			<div class={classes.panelContent}>
				<Suspense fallback={<ContainerLoader />}>
					<Show when={!isRouting()} fallback={<ContainerLoader />}>
						{props.children}
					</Show>
				</Suspense>
			</div>
		</div>
	);
}
