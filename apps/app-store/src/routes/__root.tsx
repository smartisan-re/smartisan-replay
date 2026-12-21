import { Magnifier } from "@sos/app-app-store/components/Magnifier";
import { useCanGoBack, useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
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
	const canGoBack = useCanGoBack();
	const selection = createMemo(() => {
		const { iconUri } = searchParams;
		if (!iconUri) return undefined;
		const separator = iconUri.indexOf(":");
		return {
			category: iconUri.slice(0, separator) as Services.FindIcon.RequestType["category"],
			id: iconUri.slice(separator + 1),
		};
	});
	const [icon] = createResource(selection, Services.FindIcon.Query);

	function closeIconDetail() {
		if (canGoBack()) {
			navigate(-1);
			return;
		}

		switch (selection()!.category) {
			case "system":
				navigate({ to: "/icons/system" }, { replace: true });
				return;
			case "systemCommon":
				navigate({ to: "/icons/system-common" }, { replace: true });
				return;
			case "thirdParty":
				navigate({ to: "/icons/third-party" }, { replace: true });
				return;
		}
	}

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
										if (!open) closeIconDetail();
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
