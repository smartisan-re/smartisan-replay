import iconLiaotianbao from "@sos/app-browser/assets/20190115_t_tt.png?url";
import iconChanghuxiCom from "@sos/app-browser/assets/changhuxi_com.png?url";
import iconSmartisanCom from "@sos/app-browser/assets/smartisan_com.png?url";
import { archivePages } from "@sos/app-browser/utils/archive";
import type { ArchivePageId } from "@sos/web-archive";
import { createEffect, For } from "solid-js";
import { createArchiveWebTabContent } from "../Browser/browser-routes";
import { useTabContentRootContext } from "../Browser/TabContent/TabContentRootContext";
import classes from "./index.module.scss";

const archiveIcons: Partial<Record<ArchivePageId, string>> = {
	"20190115": iconLiaotianbao,
	changhuxi: iconChanghuxiCom,
};

// 按活动发布时间从新到旧排列，归档的 ts 是录制时间。
const campaignReleaseOrder: ArchivePageId[] = [
	"smartisan-friends",
	"20190115",
	"smartisan-jianguofeeling",
	"smartisan-may",
	"smartisan-piaoliang",
];

const navigationGroups = [
	archivePages
		.filter((page) => page.category === "campaign")
		.sort((a, b) => campaignReleaseOrder.indexOf(a.id) - campaignReleaseOrder.indexOf(b.id)),
	archivePages.filter((page) => page.category === "hardware"),
	archivePages
		.filter((page) => page.category === "os")
		.sort((a, b) => b.title.localeCompare(a.title, "en", { numeric: true })),
	archivePages.filter((page) => page.category === "accessories"),
	archivePages.filter((page) => page.category === "other"),
];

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

				<For each={navigationGroups}>
					{(group) => (
						<div class={classes.RecyclerView}>
							<For each={group}>
								{(page) => (
									<button
										type="button"
										class={classes.item_navigation_website}
										title={page.title}
										onClick={() =>
											tabContentRootContext.navigate(createArchiveWebTabContent(page.id))
										}
									>
										<div
											class={classes.ic_container}
											style={{
												background: `center / cover no-repeat url(${archiveIcons[page.id] ?? iconSmartisanCom})`,
											}}
										/>
										<div class={classes.title}>{page.title}</div>
									</button>
								)}
							</For>
						</div>
					)}
				</For>
			</div>
		</div>
	);
}
