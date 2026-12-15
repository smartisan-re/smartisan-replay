import almostUrl from "@sos/app-note/assets/images/almost.svg?inline";
import classes from "./about-project.module.scss";
import type { BuiltinNoteDocument } from "./types.ts";

const text = (text: string) => ({ type: "text", text });
const image = (src: string, alt: string) => ({ type: "image", attrs: { src, alt } });
const link = (label: string, href: string, options?: { nativeLink?: boolean }) => ({
	...text(label),
	marks: [{ type: "link", attrs: { href, ...options } }],
});
type Inline = ReturnType<typeof text | typeof image> | { type: "hard_break" };
const paragraph = (...content: Inline[]) => ({ type: "paragraph", content });
const listItem = (...content: Inline[]) => ({
	type: "list_item",
	content: [paragraph(...content)],
});

export const aboutProjectNoteDocument = {
	id: "about-project",
	summary: "关于这个项目：锤子科技 TNT 操作系统的网页版复刻。",
	createdAt: "2026-12-15T00:00:00+08:00",
	updatedAt: "2026-12-15T00:00:00+08:00",
	inlineImageRenderers: {
		[almostUrl]: ({ src, alt }) =>
			(
				<span class={classes.almost} style={{ "mask-image": `url("${src}")` }}>
					<span>{alt}</span>
				</span>
			) as HTMLElement,
	},
	doc: {
		type: "doc",
		content: [
			{
				type: "heading",
				attrs: { level: 1, align: null },
				content: [{ type: "text", text: "关于这个项目" }],
			},
			paragraph(
				text("这是锤子科技TNT操作系统的网页版复刻，仍在低调开发中，距离完善还差很远，欢迎在"),
				link("GitHub", "https://github.com/smartisan-re/smartisan-replay"),
				text("上给这个项目点星星！"),
			),
			paragraph(),
			paragraph(text("Smartisan Replay这个项目包含很多部分，当前看到的网页只是其中一个，还会有：")),
			{
				type: "bullet_list",
				content: [
					listItem(
						image(almostUrl, "almost "),
						text("最全的锤子重绘图标收集，"),
						link("链接↗", "https://github.com/smartisan-re/smartisan-icons"),
						{ type: "hard_break" },
						text("（你也可以在本网页的“"),
						link("应用商店", "/app-store/icons/third-party", { nativeLink: true }),
						text("”应用里浏览这些精致的图标）"),
					),
					listItem(
						text("iOS越狱主题，包含锤子图标和锁屏，"),
						link("链接↗", "https://github.com/smartisan-re/smartisan-replay-ios-jailbreak"),
					),
				],
			},
			paragraph(),
			paragraph(
				text(
					"当然，在本项目之前，网络上已经有很多人做了类似的事情，比如数据归档、应用复刻等等，你可以在本网页的“",
				),
				link("应用商店 > 社区项目", "/app-store/community", { nativeLink: true }),
				text("”里找到这些作品。"),
			),
			paragraph(),
			paragraph(
				text("有任何想法可以在"),
				link("这里", "https://github.com/smartisan-re/smartisan-replay/discussions"),
				text("反馈，或者直接给"),
				link("我的邮箱", "mailto:realchclt@gmail.com"),
				text("发邮件。"),
			),
		],
	},
} satisfies BuiltinNoteDocument;
