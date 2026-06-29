import { useLocation, useMatch, useNavigate, useSearchParams } from "@solidjs/router";
import { Link } from "@sos/ui";
import clsx from "clsx";
import { createEffect, createSignal, untrack } from "solid-js";
import resourceClasses from "../../../resources.module.scss";
import SearchBar from "../SearchBar";
import classes from "./index.module.scss";

const SEARCH_PATH = "/search";

export default function Sidebar() {
	const [searchParams] = useSearchParams<{ query?: string }>();
	const location = useLocation();
	const navigate = useNavigate();

	const [text, setText] = createSignal(searchParams.query ?? "");

	// Keep input in sync with the URL (e.g. router-driven changes / leaving search).
	// `untrack` so this effect only re-runs on URL change, not on every keystroke.
	createEffect(() => {
		const query = searchParams.query ?? "";
		if (query !== untrack(text)) setText(query);
	});

	const handleInput = (value: string) => {
		setText(value);
		const trimmed = value.trim();
		const onSearch = location.pathname === SEARCH_PATH;

		if (trimmed) {
			navigate(`${SEARCH_PATH}?query=${encodeURIComponent(value)}`, { replace: onSearch });
		} else if (onSearch) {
			navigate("/", { replace: true });
		}
	};

	const communityMatch = useMatch(() => "/community/*");

	const systemMatch = useMatch(() => "/icons/system/*");
	const systemCommonMatch = useMatch(() => "/icons/system-common/*");
	const thirdPartyMatch = useMatch(() => "/icons/third-party/*");

	return (
		<>
			<div class={resourceClasses.search_bar}>
				<SearchBar value={text()} onValueChange={handleInput} />
			</div>

			<nav>
				<div class={classes.tv_item_nav_head}>
					<h4 class={classes.tv_nav_title}>社区项目</h4>
				</div>
				<ul>
					<li>
						<Link
							href="/community"
							class={classes.tv_item_nav_title}
							data-active={!!communityMatch()}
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
							data-active={!!systemMatch()}
						>
							<div class={clsx(classes.iv_nav_dot, classes.systemAppIcon)} />
							<span class={classes.tv_nav_title}>系统图标</span>
						</Link>
					</li>
					<li>
						<Link
							href="/icons/system-common"
							class={classes.tv_item_nav_title}
							data-active={!!systemCommonMatch()}
						>
							<div class={clsx(classes.iv_nav_dot, classes.systemCommonIcon)} />
							<span class={classes.tv_nav_title}>系统通用图标</span>
						</Link>
					</li>
					<li>
						<Link
							href="/icons/third-party"
							class={classes.tv_item_nav_title}
							data-active={!!thirdPartyMatch()}
						>
							<div class={clsx(classes.iv_nav_dot, classes.thirdPartAppIcon)} />
							<span class={classes.tv_nav_title}>三方软件图标</span>
						</Link>
					</li>
				</ul>
			</nav>
		</>
	);
}
