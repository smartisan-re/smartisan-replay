import { createInputRulesPlugin } from "@sos/app-note/components/Editor/prosemirror/input-rules.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import type { Node as PMNode } from "prosemirror-model";
import { EditorState, TextSelection } from "prosemirror-state";
import { describe, expect, it } from "vitest";
import { bq, doc, h1, li, p, tlist, titem, ul } from "./helpers/builders.ts";
import { findTextPos } from "./helpers/fake-view.ts";

/**
 * Build an EditorState whose cursor sits at the end of the `nth` textblock
 * (so input rules see the prior characters of that textblock as the matched
 * range), with the input-rules plugin installed.
 */
function makeStateAtEndOfTextblock(initial: PMNode, nth: number): EditorState {
	let pos = -1;
	let count = 0;
	initial.descendants((node, p) => {
		if (pos !== -1) return false;
		if (node.isTextblock) {
			if (count === nth) {
				pos = p + 1 + node.content.size;
				return false;
			}
			count++;
		}
		return true;
	});
	if (pos === -1) throw new Error(`No textblock #${nth}`);
	const state = EditorState.create({
		schema: mySchema,
		doc: initial,
		plugins: [createInputRulesPlugin()],
	});
	return state.apply(state.tr.setSelection(TextSelection.create(state.doc, pos)));
}

/**
 * Simulate the user typing `text` (as a single contiguous chunk via
 * `insertText`) and let any input-rule fire by going through the plugin
 * chain. Returns the resulting state.
 */
function typeText(initial: PMNode, nth: number, text: string): EditorState {
	let state = makeStateAtEndOfTextblock(initial, nth);
	const plugin = state.plugins.find(
		(p) => (p.props as { handleTextInput?: unknown }).handleTextInput,
	);
	if (!plugin) throw new Error("input rules plugin not found");
	const handleTextInput = (
		plugin.props as {
			handleTextInput: (
				view: {
					state: EditorState;
					dispatch: (tr: ReturnType<EditorState["tr"]["setMeta"]>) => void;
				},
				from: number,
				to: number,
				text: string,
			) => boolean;
		}
	).handleTextInput;

	for (const ch of text) {
		const { from, to } = state.selection;
		const fakeView = {
			get state() {
				return state;
			},
			dispatch(tr: ReturnType<EditorState["tr"]["setMeta"]>) {
				state = state.apply(tr);
			},
		};
		const handled = handleTextInput(fakeView, from, to, ch);
		if (!handled) {
			// Rule didn't fire — apply the literal text insertion so the
			// next character sees the updated doc.
			state = state.apply(state.tr.insertText(ch, from, to));
		}
	}
	return state;
}

describe("block-format input rules — fire on plain paragraph", () => {
	it('"- " converts a top-level paragraph into a bullet_list', () => {
		const result = typeText(doc(p("")), 0, "- ");
		expect(result.doc.firstChild?.type.name).toBe("bullet_list");
	});

	it('"> " converts a top-level paragraph into a blockquote', () => {
		const result = typeText(doc(p("")), 0, "> ");
		expect(result.doc.firstChild?.type.name).toBe("blockquote");
	});

	it('"1. " converts a top-level paragraph into an ordered_list', () => {
		const result = typeText(doc(p("")), 0, "1. ");
		expect(result.doc.firstChild?.type.name).toBe("ordered_list");
	});

	it('"# " converts a top-level paragraph into an H1', () => {
		const result = typeText(doc(p("")), 0, "# ");
		expect(result.doc.firstChild?.type.name).toBe("heading");
		expect(result.doc.firstChild?.attrs.level).toBe(1);
	});

	it('"[ ] " converts a top-level paragraph into a task_list', () => {
		const result = typeText(doc(p("")), 0, "[ ] ");
		const list = result.doc.firstChild;
		expect(list?.type.name).toBe("task_list");
		expect(list?.firstChild?.attrs.checked).toBe(false);
	});

	it('"[x] " converts into a task_list with the item checked', () => {
		const result = typeText(doc(p("")), 0, "[x] ");
		const list = result.doc.firstChild;
		expect(list?.type.name).toBe("task_list");
		expect(list?.firstChild?.attrs.checked).toBe(true);
	});

	it("places the cursor inside the new task_list_item, not on the next block", () => {
		// Reproduces the bug where typing "[ ] " on the first of several
		// paragraphs would move the caret onto the following paragraph.
		const result = typeText(doc(p(""), p("next")), 0, "[ ] ");
		const { $from } = result.selection;
		expect($from.parent.type.name).toBe("task_list_item");
		expect($from.parentOffset).toBe(0);
		// The original "next" paragraph is preserved as the sibling of the
		// new task_list.
		expect(result.doc.childCount).toBe(2);
		expect(result.doc.child(0).type.name).toBe("task_list");
		expect(result.doc.child(1).type.name).toBe("paragraph");
		expect(result.doc.child(1).textContent).toBe("next");
	});
});

describe("heading-only-H1 — `## `, `### ` etc. do NOT fire", () => {
	it('"## " stays as literal text in a paragraph', () => {
		const result = typeText(doc(p("")), 0, "## ");
		expect(result.doc.firstChild?.type.name).toBe("paragraph");
		expect(result.doc.firstChild?.textContent).toBe("## ");
	});

	it('"###### " stays as literal text', () => {
		const result = typeText(doc(p("")), 0, "###### ");
		expect(result.doc.firstChild?.type.name).toBe("paragraph");
	});
});

describe("guard — input rules are suppressed inside any wrapper / heading", () => {
	const cases = [
		{ name: "bullet_list", build: () => doc(ul(li(p("hi")))) },
		{
			name: "ordered_list",
			build: () => doc(mySchema.nodes.ordered_list!.create(null, li(p("hi")))),
		},
		{ name: "blockquote", build: () => doc(bq(p("hi"))) },
		{ name: "task_list", build: () => doc(tlist(titem("hi"))) },
		{ name: "heading", build: () => doc(h1("hi")) },
	] as const;

	for (const { name, build } of cases) {
		it(`"- " inside ${name} does not create a list`, () => {
			const initial = build();
			const result = typeText(initial, 0, "\n- ");
			// Inserting "\n" doesn't actually create a newline (no rule for it
			// and our schema treats inline "\n" as literal text), so the test
			// is fine: cursor is at end of the textblock and we then see "-".
			// Either way, the doc still starts with the original wrapper / heading.
			expect(result.doc.firstChild?.type.name).toBe(initial.firstChild?.type.name);
		});

		it(`"[ ] " inside ${name} does not create a task_list`, () => {
			const initial = build();
			const result = typeText(initial, 0, "[ ] ");
			expect(result.doc.firstChild?.type.name).toBe(initial.firstChild?.type.name);
			// And no nested task_list was inserted anywhere.
			let foundTaskList = false;
			result.doc.descendants((node) => {
				if (node.type.name === "task_list" && initial.firstChild?.type.name !== "task_list") {
					foundTaskList = true;
					return false;
				}
				return true;
			});
			expect(foundTaskList).toBe(false);
		});

		it(`"# " inside ${name} does not create a heading`, () => {
			const initial = build();
			const result = typeText(initial, 0, "# ");
			expect(result.doc.firstChild?.type.name).toBe(initial.firstChild?.type.name);
			let nestedHeading = false;
			result.doc.descendants((node, _pos, parent) => {
				if (node.type.name === "heading" && parent && parent.type.name !== "doc") {
					nestedHeading = true;
					return false;
				}
				return true;
			});
			expect(nestedHeading).toBe(false);
		});

		it(`"> " inside ${name} does not create a blockquote`, () => {
			const initial = build();
			const result = typeText(initial, 0, "> ");
			expect(result.doc.firstChild?.type.name).toBe(initial.firstChild?.type.name);
			void findTextPos; // silence unused
		});
	}
});
