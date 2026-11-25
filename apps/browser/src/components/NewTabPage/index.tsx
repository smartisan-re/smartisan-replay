import iconChanghuxiCom from "@sos/app-browser/assets/changhuxi_com.png?url";
import iconSmartisanCom from "@sos/app-browser/assets/smartisan_com.png?url";
import { archivePages } from "@sos/app-browser/utils/archive";
import { createEffect, For } from "solid-js";
import { createArchiveWebTabContent, createIframeTabContent } from "../Browser/browser-routes";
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
					<For each={archivePages}>
						{(archivePage) => (
							<button
								type="button"
								class={classes.item_navigation_website}
								onClick={() =>
									tabContentRootContext.navigate(createArchiveWebTabContent(archivePage.id))
								}
							>
								<div
									class={classes.ic_container}
									style={{
										background: `center / cover no-repeat url(${archivePage.id === "changhuxi" ? iconChanghuxiCom : iconSmartisanCom})`,
									}}
								/>

								<div class={classes.title}>{archivePage.title}</div>
							</button>
						)}
					</For>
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

						<div class={classes.title}>在线词典</div>
					</button>
				</div>
			</div>
		</div>
	);
}
