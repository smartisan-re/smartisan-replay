import { describe, expect, it } from "vitest";
import { createLauncherPages, dockApps, isLauncherFolder, launcherItems } from "./apps";
import { resolveLauncherIconSource } from "./icons";

describe("launcher default app layout", () => {
	it("keeps the requested desktop and Dock order with official names", () => {
		expect(launcherItems.slice(0, 28).map(({ name }) => name)).toEqual([
			"应用商店",
			"相册",
			"音乐",
			"相机",
			"日历",
			"设置",
			"计算器",
			"录音机",
			"邮件",
			"时钟",
			"游戏中心",
			"天气",
			"锤子阅读",
			"闪念胶囊",
			"欢喜云服务",
			"锤子科技论坛",
			"卡包",
			"手机管理",
			"文件管理器",
			"便签",
			"搜索",
			"屏幕录像",
			"HandShaker",
			"锤子商城",
			"视频播放器",
			"指南针",
			"远程协助",
			"写作 Beta",
		]);
		expect(dockApps.map(({ name }) => name)).toEqual(["一步", "电话", "短信", "浏览器"]);
	});

	it("puts every remaining primary system icon in the final folder", () => {
		const folders = launcherItems.filter(isLauncherFolder);
		expect(folders.map(({ name }) => name)).toEqual(["其他"]);

		const other = folders.find(({ id }) => id === "other-folder");
		expect(other?.children.map(({ name }) => name)).toEqual([
			"语音搜索服务",
			"大爆炸",
			"白板",
			"使用手册",
			"无限屏 (Beta)",
			"调频收音机",
			"子弹短信",
			"坚果Office",
			"锤子驾驶",
			"谷歌服务下载器",
			"大卫和希瑞",
			"用户反馈",
			"垃圾清理",
			"桌面",
			"Smartisan输入法",
			"转至锤子",
			"锤子服务",
			"密码钥匙",
		]);

		const desktopIds = new Set(launcherItems.map(({ id }) => id));
		const childIds = folders.flatMap(({ children }) => children.map(({ id }) => id));
		expect(new Set(childIds).size).toBe(childIds.length);
		for (const childId of childIds) expect(desktopIds.has(childId)).toBe(false);
	});

	it("repaginates the same ordered desktop for every supported grid capacity", () => {
		expect(createLauncherPages(9).map(({ length }) => length)).toEqual([9, 9, 9, 2]);
		expect(createLauncherPages(12).map(({ length }) => length)).toEqual([12, 12, 5]);
		expect(createLauncherPages(16).map(({ length }) => length)).toEqual([16, 13]);
		expect(createLauncherPages(20).map(({ length }) => length)).toEqual([20, 9]);
		expect(() => createLauncherPages(0)).toThrow("positive integer");
		expect(() => createLauncherPages(1.5)).toThrow("positive integer");
	});
});

describe("launcher icon sources", () => {
	it("reports whether a requested family or the permitted archive fallback was resolved", () => {
		expect(
			resolveLauncherIconSource(
				{
					iconUrl: "fallback.png",
					iconVariantUrls: { dark: "dark.png", light: "light.png" },
				},
				"light",
				"archive-default",
			),
		).toEqual({
			requestedFamily: "light",
			resolvedFamily: "light",
			url: "light.png",
		});
		expect(
			resolveLauncherIconSource({ iconUrl: "fallback.png" }, "transparent", "archive-default"),
		).toEqual({
			requestedFamily: "transparent",
			resolvedFamily: "archive-default",
			url: "fallback.png",
		});
		expect(() =>
			resolveLauncherIconSource({ iconUrl: "fallback.png" }, "transparent", "reject"),
		).toThrow("Missing launcher icon family transparent");
	});
});
