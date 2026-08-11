import { useMatch, useNavigate } from "@sos/app-settings/router.api.ts";
import { TabletColumnsLayout } from "@sos/ui";
import classes from "./index.module.scss";

export default function SideNav() {
	const navigate = useNavigate();
	const aboutMatch = useMatch(() => "/about");

	return (
		<nav class={classes.root}>
			<TabletColumnsLayout.Nav.Header class={classes.layout__nav_collapsible_header}>
				通用
			</TabletColumnsLayout.Nav.Header>
			<TabletColumnsLayout.Nav.Item
				startIconProps={{
					class: classes.drawable__setting_item_icon_about_land,
				}}
				content="关于"
				onClick={() => {
					navigate({ to: "/about" });
				}}
				aria-current={aboutMatch() ? "page" : undefined}
				data-active={aboutMatch() ? "true" : undefined}
			/>
		</nav>
	);
}
