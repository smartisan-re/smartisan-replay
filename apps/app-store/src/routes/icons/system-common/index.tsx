import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createResource, For } from "solid-js";
import commonClasses from "../route.module.scss";
import classes from "./index.module.scss";

export const route = defineRoute({ path: "/system-common", to: "/icons/system-common" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		systemCommon: typeof route;
	}
}

export default function SystemCommonRoute() {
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
									<img
										width={256}
										height={256}
										title="系统通用图标"
										src={icon.src}
										loading="lazy"
										class={classes.iconImage}
									/>
								)}
							</For>
						</div>
					</>
				)}
			</For>
		</div>
	);
}
