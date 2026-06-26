import type { BuiltinNoteDocument } from "./types.ts";

export const demo1NoteDocument = {
	id: "demo-1",
	summary: "周末买菜、整理照片和给老朋友回信。",
	createdAt: "2026-06-16T09:30:00+08:00",
	updatedAt: "2026-06-17T10:15:00+08:00",
	doc: {
		type: "doc",
		content: [
			{
				type: "heading",
				attrs: { level: 1, align: null },
				content: [{ type: "text", text: "周末备忘" }],
			},
			{
				type: "paragraph",
				attrs: { align: null },
				content: [{ type: "text", text: "早上先去市场买水果和咖啡豆，下午整理相册。" }],
			},
			{
				type: "bullet_list",
				content: [
					{
						type: "list_item",
						content: [
							{
								type: "paragraph",
								attrs: { align: null },
								content: [{ type: "text", text: "买苹果、番茄和面包" }],
							},
						],
					},
					{
						type: "list_item",
						content: [
							{
								type: "paragraph",
								attrs: { align: null },
								content: [{ type: "text", text: "挑三张照片发给朋友" }],
							},
						],
					},
				],
			},
		],
	},
} satisfies BuiltinNoteDocument;
