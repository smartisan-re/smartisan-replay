import icons from "../icons/icons.json" with { type: "json" };

interface ThirdPartyApp {
	name: string;
	icons: { filename: string; duplicated?: boolean; last_update_time?: string }[];
}

// TODO: 上游误收了锤子短信和电话，两个文件都是 404 页面。上游移除这两条记录后删除过滤。
export const thirdPartyIcons = Object.entries(icons as Record<string, ThirdPartyApp>)
	.filter(([id]) => id !== "com.smartisan.mms" && id !== "com.smartisan.contacts")
	.map(([, app]) => ({
		name: app.name,
		icons: app.icons.filter((icon) => !icon.duplicated),
	}));
