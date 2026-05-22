import { useNavigate } from "@solidjs/router";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { Services } from "@sos/app-app-store/services";
import { createResource, For, type JSX } from "solid-js";
import classes from "../route.module.scss";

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
							onClick={() => navigate(`/icons/third-party/${encodeURIComponent(icon.name)}`)}
						/>
					)}
				</For>
			</div>
			{props.children}
		</>
	);
}
