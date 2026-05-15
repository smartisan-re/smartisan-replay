// @vitest-environment happy-dom
import { createInputRulesPlugin } from "@sos/app-note/components/Editor/prosemirror/input-rules.ts";
import { createKeymapPlugins } from "@sos/app-note/components/Editor/prosemirror/keymap.ts";
import { createQuickBarCommands } from "@sos/app-note/components/Editor/prosemirror/quickbar-commands.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { EditorState, TextSelection } from "prosemirror-state";
import { describe, expect, it } from "vitest";
import { doc, h1, li, p, tlist, titem, ul } from "./helpers/builders.ts";
import { asEditorView, createFakeView, createState, findTextPos } from "./helpers/fake-view.ts";

/**
 * Build the plugin set for keymap testing along with QuickBar commands tied
 * to the same fake view, so command-routed shortcuts mutate the doc.
 */
function makeKeymapHarness(d: ReturnType<typeof doc>, nth = 0, parentOffset = 0) {
	const pos = findTextPos(d, nth, parentOffset);
	const state = createState(d, pos);
	const view = createFakeView(state);
	const commands = createQuickBarCommands(
		() => asEditorView(view),
		() => view.state,
	);
	const plugins = createKeymapPlugins({ commands });

	function press(key: string, opts: KeyboardEventInit = {}) {
		const event = new KeyboardEvent("keydown", { key, ...opts });
		// Walk through the keymap plugins in order until one handles the key.
		for (const plugin of plugins) {
			const handle = (
				plugin.props as {
					handleKeyDown?: (view: ReturnType<typeof asEditorView>, event: KeyboardEvent) => boolean;
				}
			).handleKeyDown;
			if (handle && handle(asEditorView(view), event)) return true;
		}
		return false;
	}

	return { press, view, commands, plugins };
}

describe("Mod-B → toggleBold", () => {
	it("toggles strong on cursor (storedMarks)", () => {
		const { press, view } = makeKeymapHarness(doc(p("hello")), 0, 0);
		press("b", { ctrlKey: true });
		const has = !!view.state.storedMarks?.some((m) => m.type.name === "strong");
		expect(has).toBe(true);
	});

	it("is a no-op inside a heading (isBoldDisabled)", () => {
		const { press, view } = makeKeymapHarness(doc(h1("title")));
		const before = view.state.doc.toJSON();
		press("b", { ctrlKey: true });
		expect(view.state.doc.toJSON()).toEqual(before);
		// And no storedMarks were added either.
		expect(view.state.storedMarks?.length ?? 0).toBe(0);
	});
});

describe("Shift-Ctrl-1 → toggleHeading (Plan A)", () => {
	it("paragraph → heading via Shift-Ctrl-1", () => {
		const { press, view } = makeKeymapHarness(doc(p("hi")));
		press("1", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("heading");
		expect(view.state.doc.firstChild?.attrs.level).toBe(1);
	});

	it("heading → paragraph via Shift-Ctrl-1 (toggle)", () => {
		const { press, view } = makeKeymapHarness(doc(h1("hi")));
		press("1", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("paragraph");
	});
});

describe("Shift-Ctrl-0 — paragraph escape hatch", () => {
	it("on heading, converts back to paragraph", () => {
		const { press, view } = makeKeymapHarness(doc(h1("hi")));
		press("0", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("paragraph");
	});

	it("on plain paragraph, is a no-op", () => {
		const { press, view } = makeKeymapHarness(doc(p("hi")));
		const before = view.state.doc.toJSON();
		press("0", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.toJSON()).toEqual(before);
	});
});

describe("Shift-Ctrl-7 / 8 / Ctrl-> — block format toggles via QuickBar", () => {
	it("Shift-Ctrl-7 toggles task_list", () => {
		const { press, view } = makeKeymapHarness(doc(p("hi")));
		press("7", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("task_list");
	});

	it("Shift-Ctrl-8 toggles bullet_list", () => {
		const { press, view } = makeKeymapHarness(doc(p("hi")));
		press("8", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("bullet_list");
	});

	it("Ctrl-> toggles blockquote", () => {
		const { press, view } = makeKeymapHarness(doc(p("hi")));
		press(">", { ctrlKey: true, shiftKey: true });
		expect(view.state.doc.firstChild?.type.name).toBe("blockquote");
	});

	it("Shift-Ctrl-7 in bullet_list converts current item to task_list (Solution C)", () => {
		const { press, view } = makeKeymapHarness(doc(ul(li(p("a")), li(p("b")), li(p("c")))), 1);
		press("7", { ctrlKey: true, shiftKey: true });
		const expected = doc(ul(li(p("a"))), tlist(titem("b")), ul(li(p("c"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});
});

describe("Shift-Ctrl-2..6 — intentionally unbound (only H1 is supported)", () => {
	for (const digit of ["2", "3", "4", "5", "6"]) {
		it(`Shift-Ctrl-${digit} does not change the doc`, () => {
			const { press, view } = makeKeymapHarness(doc(p("hi")));
			const before = view.state.doc.toJSON();
			press(digit, { ctrlKey: true, shiftKey: true });
			expect(view.state.doc.toJSON()).toEqual(before);
		});
	}
});

describe("indent shortcuts — intentionally unbound", () => {
	it("Mod-[ does nothing", () => {
		const { press, view } = makeKeymapHarness(doc(ul(li(p("hi")))));
		const before = view.state.doc.toJSON();
		press("[", { ctrlKey: true });
		expect(view.state.doc.toJSON()).toEqual(before);
	});

	it("Mod-] does nothing", () => {
		const { press, view } = makeKeymapHarness(doc(ul(li(p("hi")))));
		const before = view.state.doc.toJSON();
		press("]", { ctrlKey: true });
		expect(view.state.doc.toJSON()).toEqual(before);
	});
});

// Silence unused imports — these are reserved for future cursor-position
// keymap tests but not exercised in this file yet.
void TextSelection;

describe("Backspace — undo last input rule", () => {
	/**
	 * Build a harness that wires both the input-rules plugin and the keymap
	 * plugins onto the same state, so typing a markdown trigger fires the
	 * rule and a subsequent Backspace runs through `undoInputRule`.
	 */
	function makeUndoHarness(initial: ReturnType<typeof doc>, nth = 0, parentOffset = 0) {
		const pos = findTextPos(initial, nth, parentOffset);
		const inputRules = createInputRulesPlugin();
		const baseState = EditorState.create({
			schema: mySchema,
			doc: initial,
			plugins: [inputRules],
		});
		let state = baseState.apply(
			baseState.tr.setSelection(TextSelection.create(baseState.doc, pos)),
		);
		const view = createFakeView(state);
		// Keep view.state synced as we mutate `state` below — and also let
		// the keymap plugins read the latest state through the same fake view.
		Object.defineProperty(view, "state", {
			get: () => state,
			set: (s) => {
				state = s;
			},
		});
		const commands = createQuickBarCommands(
			() => asEditorView(view),
			() => state,
		);
		const keymapPlugins = createKeymapPlugins({ commands });

		function typeText(text: string) {
			const handleTextInput = (
				inputRules.props as {
					handleTextInput: (
						v: {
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
				if (!handled) state = state.apply(state.tr.insertText(ch, from, to));
			}
		}

		function pressBackspace(): boolean {
			const event = new KeyboardEvent("keydown", { key: "Backspace" });
			for (const plugin of keymapPlugins) {
				const handle = (
					plugin.props as {
						handleKeyDown?: (v: ReturnType<typeof asEditorView>, event: KeyboardEvent) => boolean;
					}
				).handleKeyDown;
				if (handle && handle(asEditorView(view), event)) return true;
			}
			return false;
		}

		return {
			typeText,
			pressBackspace,
			getState: () => state,
		};
	}

	it("after '[ ] ' triggers task_list, Backspace restores paragraph with caret at end (not on next block)", () => {
		// Regression: the cursor would jump to the start of the following
		// paragraph because `undoInputRule`'s default selection mapping fell
		// outside the restored textblock.
		const h = makeUndoHarness(doc(p(""), p("next")), 0, 0);
		h.typeText("[ ] ");
		// Sanity: the rule fired.
		expect(h.getState().doc.firstChild?.type.name).toBe("task_list");

		const handled = h.pressBackspace();
		expect(handled).toBe(true);

		const state = h.getState();
		// The task_list is gone, replaced by the original "[ ] " paragraph,
		// and the trailing "next" paragraph is still there.
		expect(state.doc.childCount).toBe(2);
		expect(state.doc.child(0).type.name).toBe("paragraph");
		expect(state.doc.child(0).textContent).toBe("[ ] ");
		expect(state.doc.child(1).type.name).toBe("paragraph");
		expect(state.doc.child(1).textContent).toBe("next");

		// Caret lands at the END of the restored paragraph — not on the
		// next block.
		const { $from } = state.selection;
		expect($from.parent.type.name).toBe("paragraph");
		expect($from.parent.textContent).toBe("[ ] ");
		expect($from.parentOffset).toBe("[ ] ".length);
	});

	it("after '# ' triggers heading, Backspace restores the '# ' paragraph with caret at end", () => {
		// Standard wrapping/textblock rule: caret should land at end of the
		// restored paragraph (this path was already working but we cover it
		// to guard against regressions in the rewritten caret logic).
		const h = makeUndoHarness(doc(p("")), 0, 0);
		h.typeText("# ");
		expect(h.getState().doc.firstChild?.type.name).toBe("heading");

		const handled = h.pressBackspace();
		expect(handled).toBe(true);

		const state = h.getState();
		expect(state.doc.firstChild?.type.name).toBe("paragraph");
		expect(state.doc.firstChild?.textContent).toBe("# ");
		const { $from } = state.selection;
		expect($from.parent.type.name).toBe("paragraph");
		expect($from.parentOffset).toBe("# ".length);
	});
});
