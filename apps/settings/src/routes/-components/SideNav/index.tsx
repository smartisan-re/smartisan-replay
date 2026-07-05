import { useMatch, useNavigate } from "@solidjs/router";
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
					navigate("/about");
				}}
				{...(aboutMatch() ? { "aria-current": "page", "data-active": "true" } : {})}
			/>
		</nav>
	);
}
