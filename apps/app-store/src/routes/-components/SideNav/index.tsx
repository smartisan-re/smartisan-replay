import { useMatch } from "@solidjs/router";
import { Link } from "@sos/ui";
import clsx from "clsx";
import classes from "./index.module.scss";

export default function SideNav() {
	const communityMatch = useMatch(() => "/community/*");

	const systemMatch = useMatch(() => "/icons/system/*");
	const systemCommonMatch = useMatch(() => "/icons/system-common/*");
	const thirdPartyMatch = useMatch(() => "/icons/third-party/*");

	return (
		<nav>
			<div class={classes.tv_item_nav_head}>
				<h4 class={classes.tv_nav_title}>社区项目</h4>
			</div>
			<ul>
				<li>
					<Link
						href="/community"
						class={classes.tv_item_nav_title}
						{...(communityMatch() ? { "aria-current": "page" } : {})}
					>
						<div class={clsx(classes.iv_nav_dot, classes.gameGiftIcon)} />
						<span class={classes.tv_nav_title}>社区项目</span>
					</Link>
				</li>
			</ul>

			<div class={classes.tv_item_nav_head}>
				<h4 class={classes.tv_nav_title}>Smartisan 图标</h4>
			</div>
			<ul>
				<li>
					<Link
						href="/icons/system"
						class={classes.tv_item_nav_title}
						{...(systemMatch() ? { "aria-current": "page" } : {})}
					>
						<div class={clsx(classes.iv_nav_dot, classes.systemAppIcon)} />
						<span class={classes.tv_nav_title}>系统图标</span>
					</Link>
				</li>
				<li>
					<Link
						href="/icons/system-common"
						class={classes.tv_item_nav_title}
						{...(systemCommonMatch() ? { "aria-current": "page" } : {})}
					>
						<div class={clsx(classes.iv_nav_dot, classes.systemCommonIcon)} />
						<span class={classes.tv_nav_title}>系统通用图标</span>
					</Link>
				</li>
				<li>
					<Link
						href="/icons/third-party"
						class={classes.tv_item_nav_title}
						{...(thirdPartyMatch() ? { "aria-current": "page" } : {})}
					>
						<div class={clsx(classes.iv_nav_dot, classes.thirdPartAppIcon)} />
						<span class={classes.tv_nav_title}>三方软件图标</span>
					</Link>
				</li>
			</ul>
		</nav>
	);
}
