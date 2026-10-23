import { autospacePlugin } from "@sos/app-note/components/Editor/prosemirror/autospace.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { aboutProjectNoteDocument } from "@sos/app-note/documents/about-project.ts";
import { history, redo, undo } from "prosemirror-history";
import type { Node } from "prosemirror-model";
import { EditorState, TextSelection } from "prosemirror-state";
import { describe, expect, it } from "vitest";
import { bq, doc, h1, li, p, strong, titem, tlist, ul } from "./helpers/builders.ts";

const link = (text: string) =>
	mySchema.text(text, [
		mySchema.marks.link!.create({ href: "https://github.com/smartisan-re/smartisan-replay" }),
	]);

function createState(doc: Node) {
	return EditorState.create({ doc, plugins: [autospacePlugin, history()] });
}

function ranges(state: EditorState) {
	return autospacePlugin
		.getState(state)!
		.find()
		.map(({ from, to }) => [from, to])
		.sort(([a], [b]) => a! - b!);
}

function decoratedText(state: EditorState) {
	return ranges(state).map(([from, to]) => state.doc.textBetween(from!, to!));
}

function expectConsistent(state: EditorState) {
	expect(ranges(state)).toEqual(ranges(createState(state.doc)));
	const keys = ranges(state).map((range) => range.join(":"));
	expect(new Set(keys).size).toBe(keys.length);
}

describe("autospace across inline formatting", () => {
	it("adds spacing on both sides of a link without changing its content or marks", () => {
		const initialDoc = doc(p("在", link("GitHub"), "上"));
		const state = createState(initialDoc);
		expect(ranges(state)).toEqual([
			[1, 2],
			[7, 8],
		]);
		expect(state.doc.toJSON()).toEqual(initialDoc.toJSON());
	});

	it("handles consecutive strong and link boundaries in both directions", () => {
		const state = createState(doc(p("中", strong("A"), link("文"), "B")));
		expect(ranges(state)).toEqual([
			[1, 2],
			[2, 3],
			[3, 4],
		]);
	});

	it("keeps existing mixed-script and punctuation rules within a node", () => {
		const state = createState(doc(p("中文ABC中文123。")));
		expect(decoratedText(state)).toEqual(["文", "C", "文", "3"]);
	});

	it("does not add spacing across an existing space", () => {
		expect(ranges(createState(doc(p("中文 ", link("ABC"), " 中文"))))).toEqual([]);
	});

	it("keeps supplementary Han characters intact and uses UTF-16 document positions", () => {
		const state = createState(doc(p("𠀀", link("A"), "𠀁")));
		expect(ranges(state)).toEqual([
			[1, 3],
			[3, 4],
		]);
		expect(decoratedText(state)).toEqual(["𠀀", "A"]);
	});

	it("does not bridge emoji, hard breaks, inline images or paragraphs", () => {
		const state = createState(
			doc(
				p("中", mySchema.nodes.hard_break!.create(), link("A")),
				p("中", mySchema.nodes.image!.create({ src: "test.png" }), link("A")),
				p("中😀", link("A")),
				p("中"),
				p(link("A")),
			),
		);
		expect(ranges(state)).toEqual([]);
	});

	it("handles headings, nested list paragraphs, task items and figure captions separately", () => {
		const state = createState(
			doc(
				h1("中", link("A")),
				bq(ul(li(p("中", strong("A"))))),
				tlist(titem("中", link("A"))),
				mySchema.nodes.figure!.create({ src: "test.png" }, [mySchema.text("中"), link("A")]),
			),
		);
		expect(decoratedText(state)).toEqual(["中", "中", "中", "中"]);
	});

	it("spaces the actual built-in project note around GitHub", () => {
		const state = createState(mySchema.nodeFromJSON(aboutProjectNoteDocument.doc));
		expect(decoratedText(state)).toEqual(["的", "T", "在", "b"]);
	});
});

describe("autospace updates", () => {
	it("rebuilds a long textblock without duplicating distant decorations", () => {
		let state = createState(doc(p("中A文B字C在GitHub上")));
		for (let i = 0; i < 5; i++) {
			state = state.apply(state.tr.insertText("X", 2));
			expectConsistent(state);
			state = state.apply(state.tr.delete(2, 3));
			expectConsistent(state);
		}
		expect(decoratedText(state)).toHaveLength(8);
	});

	it("updates both sides of a link when inserting and deleting text", () => {
		let state = createState(doc(p("在", link("GitHub"), "上")));
		state = state.apply(state.tr.insertText(" ", 2));
		expect(decoratedText(state)).toEqual(["b"]);
		expectConsistent(state);
		state = state.apply(state.tr.delete(2, 3));
		expect(decoratedText(state)).toEqual(["在", "b"]);
		expectConsistent(state);
		state = state.apply(state.tr.insertText("中", 5));
		expect(decoratedText(state)).toEqual(["在", "t", "中", "b"]);
		expectConsistent(state);
	});

	it("preserves spacing when adding and removing marks", () => {
		let state = createState(doc(p("在GitHub上")));
		const expected = ranges(state);
		state = state.apply(
			state.tr.addMark(2, 8, mySchema.marks.link!.create({ href: "https://example.com" })),
		);
		expect(ranges(state)).toEqual(expected);
		state = state.apply(state.tr.addMark(1, 4, mySchema.marks.strong!.create()));
		expect(ranges(state)).toEqual(expected);
		state = state.apply(state.tr.removeMark(1, 9));
		expect(ranges(state)).toEqual(expected);
		expectConsistent(state);
	});

	it("maps each step through only subsequent steps, including edits in other blocks", () => {
		let state = createState(doc(p("中A"), p("中文"), p("文B")));
		const tr = state.tr.insertText("一二三四五六七八九十", 1);
		tr.insertText("X", tr.doc.child(0).nodeSize + 2);
		tr.insertText("ABC", 1);
		tr.delete(4, 14);
		state = state.apply(tr);
		expect(decoratedText(state)).toEqual(["C", "中", "中", "X", "文"]);
		expectConsistent(state);
	});

	it("updates spacing when splitting and joining paragraphs", () => {
		let state = createState(doc(p("中A")));
		state = state.apply(state.tr.split(2));
		expect(ranges(state)).toEqual([]);
		expectConsistent(state);
		state = state.apply(state.tr.join(3));
		expect(ranges(state)).toEqual([[1, 2]]);
		expectConsistent(state);
	});

	it("handles deleting several blocks and replacing the document", () => {
		let state = createState(doc(p("中A"), p("文B"), p("字C")));
		state = state.apply(state.tr.delete(2, 10));
		expect(decoratedText(state)).toEqual(["中"]);
		expectConsistent(state);
		state = state.apply(
			state.tr.replaceWith(0, state.doc.content.size, p("在", link("GitHub"), "上")),
		);
		expect(decoratedText(state)).toEqual(["在", "b"]);
		expectConsistent(state);
		state = state.apply(
			state.tr.replaceWith(0, state.doc.content.size, mySchema.nodes.paragraph!.create()),
		);
		expect(ranges(state)).toEqual([]);
		expectConsistent(state);
	});

	it("restores a boundary after removing an inline image", () => {
		let state = createState(doc(p("中A")));
		state = state.apply(state.tr.insert(2, mySchema.nodes.image!.create({ src: "test.png" })));
		expect(ranges(state)).toEqual([]);
		state = state.apply(state.tr.delete(2, 3));
		expect(ranges(state)).toEqual([[1, 2]]);
		expectConsistent(state);
	});

	it("keeps incremental results correct through undo and redo", () => {
		let state = createState(doc(p("在", link("GitHub"), "上")));
		state = state.apply(state.tr.insertText(" ", 2));
		expect(decoratedText(state)).toEqual(["b"]);
		expect(
			undo(state, (tr) => {
				state = state.apply(tr);
			}),
		).toBe(true);
		expect(decoratedText(state)).toEqual(["在", "b"]);
		expectConsistent(state);
		expect(
			redo(state, (tr) => {
				state = state.apply(tr);
			}),
		).toBe(true);
		expect(decoratedText(state)).toEqual(["b"]);
		expectConsistent(state);
	});

	it("shares the complete-textblock refresh for composition and document changes", () => {
		let state = createState(doc(p("在", link("GitHub"), "上")));
		for (let i = 0; i < 3; i++) {
			state = state.apply(state.tr.setMeta("autospace-composition", { from: 2, to: 2 }));
			expect(decoratedText(state)).toEqual(["在", "b"]);
			expectConsistent(state);
		}
		state = state.apply(
			state.tr.insertText(" ", 2).setMeta("autospace-composition", { from: 3, to: 3 }),
		);
		expect(decoratedText(state)).toEqual(["b"]);
		expectConsistent(state);
	});

	it("reuses decorations when only the selection changes", () => {
		const state = createState(doc(p("中A")));
		const next = state.apply(state.tr.setSelection(TextSelection.create(state.doc, 2)));
		expect(autospacePlugin.getState(next)).toBe(autospacePlugin.getState(state));
	});
});
