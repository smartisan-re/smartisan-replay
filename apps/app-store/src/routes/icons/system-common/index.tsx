import { useNavigate, useSearchParams } from "@sos/app-app-store/router.api.ts";
import { Services } from "@sos/app-app-store/services";
import { defineRoute, type RouteSearch } from "@sos/router";
import { createResource, For } from "solid-js";
import type { route as rootRoute } from "../../__root";
import commonClasses from "../route.module.scss";
import classes from "./index.module.scss";

export const route = defineRoute({ path: "/system-common", to: "/icons/system-common" }).withTypes<{
	search: RouteSearch<typeof rootRoute>;
}>();

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		systemCommon: typeof route;
	}
}

export default function SystemCommonRoute() {
	const [searchParams] = useSearchParams("/icons/system-common");
	const navigate = useNavigate();
	const [iconGroups] = createResource(() => Services.GetSystemCommonIconGroups.Query(), {
		initialValue: [],
	});

	return (
		<div class={commonClasses.container}>
			<For each={iconGroups()}>
				{(iconGroup) => (
					<>
						<h4 class={commonClasses.tv_category_title}>{iconGroup.name}</h4>
						<div class={commonClasses.tv_pager_title_space} />
						<div class={classes.iconListGroup}>
							<For each={iconGroup.icons}>
								{(icon) => (
									<button
										type="button"
										title={icon.name}
										onClick={() =>
											navigate(
												{
													to: "/icons/system-common",
													search: { ...searchParams, iconUri: `systemCommon:${icon.id}` },
												},
												{ scroll: false },
											)
										}
									>
										<img
											width={256}
											height={256}
											alt={icon.name}
											src={icon.src}
											loading="lazy"
											class={classes.iconImage}
										/>
									</button>
								)}
							</For>
						</div>
					</>
				)}
			</For>
		</div>
	);
}
