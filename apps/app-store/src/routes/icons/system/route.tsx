import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { defineRoute, type RouteSearch } from "@sos/router";
import { createResource, For } from "solid-js";
import type { route as rootRoute } from "../../__root";
import classes from "../route.module.scss";

export const route = defineRoute({ path: "/system", to: "/icons/system" }).withTypes<{
	search: RouteSearch<typeof rootRoute>;
}>();

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		system: typeof route;
	}
}

export default function SystemPage() {
	const [searchParams] = useSearchParams("/icons/system");
	const navigate = useNavigate();
	const [icons] = createResource(() => Services.GetSystemIcons.Query(), { initialValue: [] });

	return (
		<div class={classes.iconListGroup}>
			<For each={icons()}>
				{(icon) => (
					<IconItem
						icon={icon}
						onClick={() =>
							navigate(
								{
									to: "/icons/system",
									search: { ...searchParams, category: "system", iconId: icon.name },
								},
								{ scroll: false },
							)
						}
					/>
				)}
			</For>
		</div>
	);
}
