import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import SearchBar from "@sos/app-app-store/routes/-components/SearchBar";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createMemo, createResource, type JSX, Show, Suspense } from "solid-js";
import { AppLayout } from "./-components/AppLayout";
import IconDetailOverlay from "./-components/IconDetailOverlay";
import SideNav from "./-components/SideNav";
import classes from "./__root.module.scss";

export const route = defineRoute("/").withTypes<{
	search: { category?: Services.FindIcon.RequestType["category"]; iconId?: string };
}>();

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		root: typeof route;
	}
}

interface RootLayoutProps {
	children?: JSX.Element;
}

export default function RootLayout(props: RootLayoutProps) {
	const [searchParams] = useSearchParams("/");
	const navigate = useNavigate();
	const selection = createMemo(() => {
		const { category, iconId } = searchParams;
		return category && iconId ? { category, name: iconId } : undefined;
	});
	const [icon] = createResource(selection, Services.FindIcon.Query);

	return (
		<AppLayout.Root class={classes.root}>
			<AppLayout.Aside>
				<AppLayout.AsideHeader>
					<SearchBar />
				</AppLayout.AsideHeader>
				<SideNav />
			</AppLayout.Aside>
			{props.children}
			<Show when={selection()}>
				<Suspense>
					<Show when={icon()}>
						{(value) => <IconDetailOverlay icon={value()} onClose={() => navigate(-1)} />}
					</Show>
				</Suspense>
			</Show>
		</AppLayout.Root>
	);
}
