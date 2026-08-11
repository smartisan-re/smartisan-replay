import { useNavigate } from "@sos/app-app-store/router.api.ts";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createResource, For, type JSX } from "solid-js";
import classes from "../route.module.scss";

export const route = defineRoute({ path: "/third-party", to: "/icons/third-party" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		thirdParty: typeof route;
	}
}

interface ThirdPartyLayoutProps {
	children?: JSX.Element;
}

export default function ThirdPartyLayout(props: ThirdPartyLayoutProps) {
	const navigate = useNavigate();
	const [icons] = createResource(() => Services.GetThirdPartyIcons.Query(), { initialValue: [] });

	return (
		<>
			<div class={classes.iconListGroup}>
				<For each={icons()}>
					{(icon) => (
						<IconItem
							icon={icon}
							onClick={() =>
								navigate({ to: "/icons/third-party/:iconId", params: { iconId: icon.name } })
							}
						/>
					)}
				</For>
			</div>
			{props.children}
		</>
	);
}
