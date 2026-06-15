import { useNavigate, useParams } from "@solidjs/router";
import { Services } from "@sos/app-app-store/services";
import { createResource, Show } from "solid-js";
import IconDetailOverlay from "../../-components/IconDetailOverlay";

export default function ThirdPartyIconDetailRoute() {
	const params = useParams<{ iconId: string }>();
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
