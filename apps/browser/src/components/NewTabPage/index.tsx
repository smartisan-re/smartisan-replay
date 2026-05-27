import iconSmartisanCom from "@sos/app-browser/assets/smartisan_com.png?url";
import { createEffect, For } from "solid-js";
import { createIframeTabContent } from "../Browser/browser-routes";
import { useTabContentRootContext } from "../Browser/TabContent/TabContentRootContext";
import classes from "./index.module.scss";

export function NewTabPage() {
	const tabContentRootContext = useTabContentRootContext();

	createEffect(() => {
		tabContentRootContext.setTitle("新标签页");
	});

	return (
		<div class={classes.root}>
			<div class={classes.inner}>
				<div class={classes.navHeader}>
					<div class={classes.search_engine_icon}></div>

					<div class={classes.search_bar_home}>
						<input type="search" placeholder="在发牌手中搜索，或者输入一个网址" />
					</div>
				</div>

				<div class={classes.RecyclerView}>
					<For each={Array.from({ length: 20 })}>
						{() => (
							<button
								type="button"
								class={classes.item_navigation_website}
								onClick={() =>
									tabContentRootContext.navigate(
										createIframeTabContent("https://smartisandict.youdao.com/dict?q=坚果"),
									)
								}
							>
								<div
									class={classes.ic_container}
									style={{
										background: `center / cover no-repeat url(${iconSmartisanCom})`,
									}}
								/>

								<div class={classes.title}>锤子商城</div>
							</button>
						)}
					</For>
				</div>
			</div>
		</div>
	);
}
