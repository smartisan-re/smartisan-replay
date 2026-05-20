import { useNavigate } from "@solidjs/router";
import IconItem from "@sos/app-app-store/routes/-components/IconItem";
import { createResource, For, type JSX } from "solid-js";
import { loadIcons } from "../../-utils/icon-loader";
import classes from "../route.module.scss";

interface SystemLayoutProps {
	children?: JSX.Element;
}

export default function SystemLayout(props: SystemLayoutProps) {
	const navigate = useNavigate();
	const [icons] = createResource(() => loadIcons("system"));

	return (
		<>
			<div class={classes.iconListGroup}>
				<For each={icons()}>
					{(icon) => (
						<IconItem
							icon={icon}
							onClick={() => navigate(`/icons/system/${encodeURIComponent(icon.name)}`)}
						/>
					)}
				</For>
			</div>
			{props.children}
		</>
	);
}
