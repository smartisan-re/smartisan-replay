import { autoMergeListsPlugin } from "@sos/app-note/components/Editor/prosemirror/auto-merge-lists.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import type { Node as PMNode } from "prosemirror-model";
import { EditorState } from "prosemirror-state";
import { describe, expect, it } from "vitest";
import { bq, doc, h1, li, p, tlist, titem, ul } from "./helpers/builders.ts";

/**
 * Build a state from `initial` and dispatch a single transaction that
 * replaces the whole doc with `replacement`. The auto-merge plugin runs
 * via `appendTransaction`, so the resulting state's doc reflects any merges
 * the plugin applied.
 */
function applyReplaceAll(initial: PMNode, replacement: PMNode) {
	const state = EditorState.create({
		schema: mySchema,
		doc: initial,
		plugins: [autoMergeListsPlugin()],
	});
	const tr = state.tr.replaceWith(0, state.doc.content.size, replacement.content);
	const result = state.applyTransaction(tr);
	return result;
}

describe("autoMergeListsPlugin — direct adjacencies", () => {
	it("merges two adjacent bullet_lists into one", () => {
		const result = applyReplaceAll(doc(p("seed")), doc(ul(li(p("A"))), ul(li(p("B")))));
		const expected = doc(ul(li(p("A")), li(p("B"))));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("merges three adjacent bullet_lists into one", () => {
		const result = applyReplaceAll(
			doc(p("seed")),
			doc(ul(li(p("A"))), ul(li(p("B"))), ul(li(p("C")))),
		);
		const expected = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("merges adjacent task_lists", () => {
		const result = applyReplaceAll(doc(p("seed")), doc(tlist(titem("A")), tlist(titem("B"))));
		const expected = doc(tlist(titem("A"), titem("B")));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("leaves bullet | paragraph | bullet alone", () => {
		const intended = doc(ul(li(p("A"))), p("mid"), ul(li(p("B"))));
		const result = applyReplaceAll(doc(p("seed")), intended);
		expect(result.state.doc.toJSON()).toEqual(intended.toJSON());
	});

	it("does not merge bullet_list with task_list (different types)", () => {
		const intended = doc(ul(li(p("A"))), tlist(titem("B")));
		const result = applyReplaceAll(doc(p("seed")), intended);
		expect(result.state.doc.toJSON()).toEqual(intended.toJSON());
	});
});

describe("autoMergeListsPlugin — merge after deletion", () => {
	it("deleting middle paragraph between two bullet_lists merges them", () => {
		const state = EditorState.create({
			schema: mySchema,
			doc: doc(ul(li(p("A"))), p("X"), ul(li(p("B")))),
			plugins: [autoMergeListsPlugin()],
		});
		// Find the middle paragraph "X" and delete it.
		let xFrom = -1;
		let xTo = -1;
		state.doc.descendants((node, pos) => {
			if (xFrom !== -1) return false;
			if (node.type.name === "paragraph" && node.textContent === "X") {
				xFrom = pos;
				xTo = pos + node.nodeSize;
				return false;
			}
			return true;
		});
		const tr = state.tr.delete(xFrom, xTo);
		const result = state.applyTransaction(tr);
		const expected = doc(ul(li(p("A")), li(p("B"))));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("deleting a heading between two task_lists merges them", () => {
		const state = EditorState.create({
			schema: mySchema,
			doc: doc(tlist(titem("A")), h1("mid"), tlist(titem("B"))),
			plugins: [autoMergeListsPlugin()],
		});
		let from = -1;
		let to = -1;
		state.doc.descendants((node, pos) => {
			if (from !== -1) return false;
			if (node.type.name === "heading") {
				from = pos;
				to = pos + node.nodeSize;
				return false;
			}
			return true;
		});
		const tr = state.tr.delete(from, to);
		const result = state.applyTransaction(tr);
		const expected = doc(tlist(titem("A"), titem("B")));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});
});

describe("autoMergeListsPlugin — nested wrappers", () => {
	it("merges adjacent bullet_lists nested inside a blockquote", () => {
		const result = applyReplaceAll(doc(p("seed")), doc(bq(ul(li(p("A"))), ul(li(p("B"))))));
		const expected = doc(bq(ul(li(p("A")), li(p("B")))));
		expect(result.state.doc.toJSON()).toEqual(expected.toJSON());
	});
});

describe("autoMergeListsPlugin — no-op behaviour", () => {
	it("returns null (no extra transaction) when nothing to merge", () => {
		const state = EditorState.create({
			schema: mySchema,
			doc: doc(p("A"), p("B")),
			plugins: [autoMergeListsPlugin()],
		});
		const tr = state.tr.insertText("!", state.doc.content.size - 1);
		const result = state.applyTransaction(tr);
		// Exactly one transaction (the original); plugin did not append.
		expect(result.transactions.length).toBe(1);
	});

	it("survives many adjacent lists without exploding", () => {
		const items: PMNode[] = [];
		for (let i = 0; i < 50; i++) items.push(ul(li(p(String(i)))));
		const result = applyReplaceAll(doc(p("seed")), doc(...items));
		// All 50 should be collapsed into a single bullet_list with 50 items.
		expect(result.state.doc.childCount).toBe(1);
		expect(result.state.doc.firstChild?.type.name).toBe("bullet_list");
		expect(result.state.doc.firstChild?.childCount).toBe(50);
	});
});
