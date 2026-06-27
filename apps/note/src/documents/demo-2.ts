import type { BuiltinNoteDocument } from "./types.ts";

export const demo2NoteDocument = {
	id: "demo-2",
	summary: "一个关于编辑器复刻的小计划。",
	createdAt: "2026-06-15T20:00:00+08:00",
	updatedAt: "2026-06-17T11:40:00+08:00",
	doc: {
		type: "doc",
		content: [
			{
				type: "heading",
				attrs: { level: 1, align: "center" },
				content: [{ type: "text", text: "编辑器计划" }],
			},
			{
				type: "paragraph",
				attrs: { align: null },
				content: [{ type: "text", text: "先把内置文档跑通，再补齐真实便签的排版细节。" }],
			},
			{
				type: "blockquote",
				content: [
					{
						type: "paragraph",
						attrs: { align: null },
						content: [{ type: "text", text: "目标是打开就能编辑，不依赖本地文件。" }],
					},
				],
			},
			{
				type: "task_list",
				content: [
					{
						type: "task_list_item",
						attrs: { checked: true },
						content: [{ type: "text", text: "支持 /notes/:noteId" }],
					},
					{
						type: "task_list_item",
						attrs: { checked: false },
						content: [{ type: "text", text: "继续补便签列表样式" }],
					},
				],
			},
		],
	},
} satisfies BuiltinNoteDocument;
