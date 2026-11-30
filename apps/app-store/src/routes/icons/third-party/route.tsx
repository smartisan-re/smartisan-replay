import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { defineRoute, type RouteSearch } from "@sos/router";
import { createResource, For } from "solid-js";
import type { route as rootRoute } from "../../__root";
import classes from "../route.module.scss";

export const route = defineRoute({ path: "/third-party", to: "/icons/third-party" }).withTypes<{
	search: RouteSearch<typeof rootRoute>;
}>();

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		thirdParty: typeof route;
	}
}

export default function ThirdPartyPage() {
	const [searchParams] = useSearchParams("/icons/third-party");
	const navigate = useNavigate();
	const [icons] = createResource(() => Services.GetThirdPartyIcons.Query(), { initialValue: [] });

	return (
		<div class={classes.iconListGroup}>
			<For each={icons()}>
				{(icon) => (
					<IconItem
						icon={icon}
						onClick={() =>
							navigate(
								{
									to: "/icons/third-party",
									search: { ...searchParams, category: "thirdParty", iconId: icon.name },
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
