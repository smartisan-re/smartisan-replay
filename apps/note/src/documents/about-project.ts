import type { BuiltinNoteDocument } from "./types.ts";

export const aboutProjectNoteDocument = {
	id: "about-project",
	summary: "关于这个项目：锤子科技 TNT 操作系统的网页端复刻。",
	createdAt: "2026-10-20T21:24:42+08:00",
	updatedAt: "2026-10-20T21:24:42+08:00",
	doc: {
		type: "doc",
		content: [
			{
				type: "heading",
				attrs: { level: 1, align: null },
				content: [{ type: "text", text: "关于这个项目" }],
			},
			{
				type: "paragraph",
				attrs: { align: null },
				content: [
					{
						type: "text",
						text: "这是一个锤子科技的TNT操作系统的网页端复刻，还没有太多想介绍的，正在低调开发中，可以在",
					},
					{
						type: "text",
						text: "GitHub",
						marks: [
							{
								type: "link",
								attrs: {
									href: "https://github.com/smartisan-re/smartisan-replay",
									title: "按住 Ctrl / ⌘ 点击打开 GitHub 仓库",
								},
							},
						],
					},
					{ type: "text", text: "上给我们点星星。" },
				],
			},
		],
	},
} satisfies BuiltinNoteDocument;
