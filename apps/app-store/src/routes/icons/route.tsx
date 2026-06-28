import { useLocation } from "@solidjs/router";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import { type JSX, Show, Suspense } from "solid-js";
import ContainerLoader from "../-components/ContainerLoader";
import classes from "./route.module.scss";

interface IconsLayoutProps {
	children?: JSX.Element;
}

export default function IconsLayout(props: IconsLayoutProps) {
	const location = useLocation();
	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar>Smartisan 图标</AppLayout.MainToolbar>
			<AppLayout.MainContent>
				<Show when={location.pathname.split("/").slice(0, 3).join("/")} keyed>
					<Suspense fallback={<ContainerLoader />}>{props.children}</Suspense>
				</Show>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
