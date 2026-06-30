import { autoMergeListsPlugin } from "@sos/app-note/components/Editor/prosemirror/auto-merge-lists.ts";
import { createQuickBarCommands } from "@sos/app-note/components/Editor/prosemirror/quickbar-commands.ts";
import { describe, expect, it } from "vitest";
import { doc, li, p, tlist, titem, ul } from "./helpers/builders.ts";
import { asEditorView, createFakeView, createState, findTextPos } from "./helpers/fake-view.ts";

/**
 * Like the helper in other test files, but with the auto-merge plugin
 * installed so we can observe Solution C + auto-merge together.
 */
function makeCommands(d: ReturnType<typeof doc>, nth = 0, parentOffset = 0) {
	const pos = findTextPos(d, nth, parentOffset);
	const state = createState(d, pos, [autoMergeListsPlugin()]);
	const view = createFakeView(state);
	const commands = createQuickBarCommands(
		() => asEditorView(view),
		() => view.state,
	);
	return { commands, view };
}

describe("integration: Solution C + auto-merge", () => {
	it("toggling a sandwiched paragraph into bullet merges with both neighbours", () => {
		// bullet(A) | paragraph(B, cursor) | bullet(C) → bullet(A, B, C)
		const initial = doc(ul(li(p("A"))), p("B"), ul(li(p("C"))));
		const { commands, view } = makeCommands(initial, 1);
		commands.toggleList();
		const expected = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("toggling a middle bullet off does NOT auto-merge the two halves (different separator)", () => {
		const initial = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		const { commands, view } = makeCommands(initial, 1);
		commands.toggleList();
		const expected = doc(ul(li(p("A"))), p("B"), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("toggling a middle bullet to task does NOT merge (different list types)", () => {
		const initial = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		const { commands, view } = makeCommands(initial, 1);
		commands.toggleTaskList();
		const expected = doc(ul(li(p("A"))), tlist(titem("B")), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("round-trip: list-off then list-on rejoins the original list", () => {
		const initial = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		const { commands, view } = makeCommands(initial, 1);

		commands.toggleList(); // bullet(A) | p(B) | bullet(C)
		commands.toggleList(); // p(B) becomes a list and merges with neighbours

		const expected = doc(ul(li(p("A")), li(p("B")), li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("toggling adjacent bullet items individually to task creates one merged task_list", () => {
		// bullet(A, B) → toggleTaskList on B → bullet(A) | task(B)
		const { commands, view } = makeCommands(doc(ul(li(p("A")), li(p("B")))), 1);
		commands.toggleTaskList();
		// Now cursor sits inside task_list_item B. Convert A to task too by
		// repositioning the cursor and toggling there as well.
		// (We do this in a second fake-view pass for clarity.)

		const intermediate = view.state.doc;
		expect(intermediate.toJSON()).toEqual(doc(ul(li(p("A"))), tlist(titem("B"))).toJSON());

		// Move cursor into A and toggle.
		const nextDoc = view.state.doc;
		const aPos = findTextPos(nextDoc, 0, 0);
		const next = makeCommands(intermediate, 0, 0);
		// makeCommands rebuilt state, so use its view+commands instead.
		next.commands.toggleTaskList();
		// Expect a single task_list with both A and B as items.
		const expected = doc(tlist(titem("A"), titem("B")));
		expect(next.view.state.doc.toJSON()).toEqual(expected.toJSON());
		void aPos; // silence unused
	});
});
