import { useNavigate } from "@sos/app-app-store/router.api.ts";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createResource, For, type JSX } from "solid-js";
import classes from "../route.module.scss";

export const route = defineRoute({ path: "/system", to: "/icons/system" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		system: typeof route;
	}
}

interface SystemLayoutProps {
	children?: JSX.Element;
}

export default function SystemLayout(props: SystemLayoutProps) {
	const navigate = useNavigate();
	const [icons] = createResource(() => Services.GetSystemIcons.Query(), { initialValue: [] });

	return (
		<>
			<div class={classes.iconListGroup}>
				<For each={icons()}>
					{(icon) => (
						<IconItem
							icon={icon}
							onClick={() =>
								navigate({ to: "/icons/system/:iconId", params: { iconId: icon.name } })
							}
						/>
					)}
				</For>
			</div>
			{props.children}
		</>
	);
}
