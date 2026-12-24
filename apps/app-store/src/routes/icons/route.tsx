import { useLocation } from "@sos/app-app-store/router.api.ts";
import { AppLayout } from "@sos/app-app-store/routes/-components/AppLayout";
import { defineRoute } from "@sos/router";
import { type JSX, Show, Suspense } from "solid-js";
import ContainerLoader from "../-components/ContainerLoader";

export const route = defineRoute("/icons");

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		icons: typeof route;
	}
}

interface IconsLayoutProps {
	children?: JSX.Element;
}

export default function IconsLayout(props: IconsLayoutProps) {
	const location = useLocation("/icons");
	return (
		<AppLayout.Main>
			<AppLayout.MainToolbar content="Smartisan 图标" />
			<AppLayout.MainContent>
				<Show when={location.pathname.split("/").slice(0, 3).join("/")} keyed>
					<Suspense fallback={<ContainerLoader />}>{props.children}</Suspense>
				</Show>
			</AppLayout.MainContent>
		</AppLayout.Main>
	);
}
