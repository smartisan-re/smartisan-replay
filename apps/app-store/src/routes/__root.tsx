import { Magnifier } from "@sos/app-app-store/components/Magnifier";
import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import SearchBar from "@sos/app-app-store/routes/-components/SearchBar";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { Dialog } from "@sos/ui/primitive";
import { createMemo, createResource, type JSX, Show, Suspense } from "solid-js";
import { AppLayout } from "./-components/AppLayout";
import SideNav from "./-components/SideNav";
import classes from "./__root.module.scss";
import { IconDetailDialog } from "./_components/IconDetailDialog";
import IconDetailInspector from "./_components/IconDetailInspector";

export const route = defineRoute("/").withTypes<{
	search: { iconUri?: `${Services.FindIcon.RequestType["category"]}:${string}` };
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
		const { iconUri } = searchParams;
		if (!iconUri) return undefined;
		const separator = iconUri.indexOf(":");
		return {
			category: iconUri.slice(0, separator) as Services.FindIcon.RequestType["category"],
			name: iconUri.slice(separator + 1),
		};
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
						{(value) => (
							<Magnifier.Root>
								<Dialog.Root
									open={true}
									onOpenChange={(open) => {
										if (!open) navigate(-1);
									}}
								>
									<Dialog.Portal>
										<IconDetailDialog.Backdrop />
										<IconDetailInspector icon={value()} />
									</Dialog.Portal>
								</Dialog.Root>
							</Magnifier.Root>
						)}
					</Show>
				</Suspense>
			</Show>
		</AppLayout.Root>
	);
}
