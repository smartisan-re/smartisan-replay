import { Link, useCurrentMatches } from "@sos/app-app-store/router.api.ts";
import clsx from "clsx";
import classes from "./index.module.scss";

export default function SideNav() {
	const currentMatches = useCurrentMatches();

	type RoutePattern = ReturnType<typeof currentMatches>[number]["pattern"];
	const routeMatched = (pattern: RoutePattern) =>
		currentMatches().some((match) => match.pattern === pattern);

	return (
		<nav>
			<div class={classes.tv_item_nav_head}>
				<h4 class={classes.tv_nav_title}>社区项目</h4>
			</div>
			<ul>
				<li>
					<Link
						href={{ to: "/community" }}
						class={classes.tv_item_nav_title}
						aria-current={routeMatched("/community") ? "page" : undefined}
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
						href={{ to: "/icons/system" }}
						class={classes.tv_item_nav_title}
						aria-current={routeMatched("/icons/system") ? "page" : undefined}
					>
						<div class={clsx(classes.iv_nav_dot, classes.systemAppIcon)} />
						<span class={classes.tv_nav_title}>系统图标</span>
					</Link>
				</li>
				<li>
					<Link
						href={{ to: "/icons/system-common" }}
						class={classes.tv_item_nav_title}
						aria-current={routeMatched("/icons/system-common") ? "page" : undefined}
					>
						<div class={clsx(classes.iv_nav_dot, classes.systemCommonIcon)} />
						<span class={classes.tv_nav_title}>系统通用图标</span>
					</Link>
				</li>
				<li>
					<Link
						href={{ to: "/icons/third-party" }}
						class={classes.tv_item_nav_title}
						aria-current={routeMatched("/icons/third-party") ? "page" : undefined}
					>
						<div class={clsx(classes.iv_nav_dot, classes.thirdPartAppIcon)} />
						<span class={classes.tv_nav_title}>三方软件图标</span>
					</Link>
				</li>
			</ul>
		</nav>
	);
}
