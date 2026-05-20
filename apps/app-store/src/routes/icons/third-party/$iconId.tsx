import { useNavigate, useParams } from "@solidjs/router";
import { createResource, Show } from "solid-js";
import IconDetailOverlay from "../../-components/IconDetailOverlay";
import { findIcon } from "../../-utils/icon-loader";

export default function ThirdPartyIconDetailRoute() {
	const params = useParams<{ iconId: string }>();
	const navigate = useNavigate();

	const [icon] = createResource(
		() => params.iconId,
		(raw) => findIcon("thirdParty", decodeURIComponent(raw)),
	);

	return (
		<Show when={icon()}>
			{(value) => <IconDetailOverlay icon={value()} onClose={() => navigate(-1)} />}
		</Show>
	);
}
