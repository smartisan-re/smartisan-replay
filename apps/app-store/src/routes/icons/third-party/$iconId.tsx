import { useNavigate, useParams } from "@sos/app-app-store/router.api.ts";
import { Services } from "@sos/app-app-store/services";
import { defineRoute } from "@sos/router";
import { createResource, Show } from "solid-js";
import IconDetailOverlay from "../../-components/IconDetailOverlay";

export const route = defineRoute({ path: "/:iconId", to: "/icons/third-party/:iconId" });

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		thirdPartyIcon: typeof route;
	}
}

export default function ThirdPartyIconDetailRoute() {
	const params = useParams("/icons/third-party/:iconId");
	const navigate = useNavigate();

	const [icon] = createResource(
		() => params.iconId,
		(raw) => Services.FindIcon.Query({ category: "thirdParty", name: decodeURIComponent(raw) }),
	);

	return (
		<Show when={icon()}>
			{(value) => <IconDetailOverlay icon={value()} onClose={() => navigate(-1)} />}
		</Show>
	);
}
