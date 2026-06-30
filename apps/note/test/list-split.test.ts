import { createQuickBarCommands } from "@sos/app-note/components/Editor/prosemirror/quickbar-commands.ts";
import { describe, expect, it } from "vitest";
import { bq, doc, h1, li, p, tlist, titem, ul } from "./helpers/builders.ts";
import { asEditorView, createFakeView, createState, findTextPos } from "./helpers/fake-view.ts";

function makeCommands(d: ReturnType<typeof doc>, nth = 0, parentOffset = 0) {
	const pos = findTextPos(d, nth, parentOffset);
	const state = createState(d, pos);
	const view = createFakeView(state);
	const commands = createQuickBarCommands(
		() => asEditorView(view),
		() => view.state,
	);
	return { commands, view };
}

describe("Solution C — single-item wrapper degenerates", () => {
	it("single bullet item → toggleList removes the wrapper", () => {
		const { commands, view } = makeCommands(doc(ul(li(p("A")))));
		commands.toggleList();
		expect(view.state.doc.toJSON()).toEqual(doc(p("A")).toJSON());
	});

	it("single task item → toggleTaskList removes the wrapper", () => {
		const { commands, view } = makeCommands(doc(tlist(titem("A"))));
		commands.toggleTaskList();
		expect(view.state.doc.toJSON()).toEqual(doc(p("A")).toJSON());
	});

	it("single-paragraph blockquote → toggleBlockquote removes the wrapper", () => {
		const { commands, view } = makeCommands(doc(bq(p("A"))));
		commands.toggleBlockquote();
		expect(view.state.doc.toJSON()).toEqual(doc(p("A")).toJSON());
	});
});

describe("Solution C — multi-item wrapper splits around cursor", () => {
	const threeBullets = () => doc(ul(li(p("A")), li(p("B")), li(p("C"))));

	it("cursor in middle item, toggleList off → before/para/after", () => {
		const { commands, view } = makeCommands(threeBullets(), 1);
		commands.toggleList();
		const expected = doc(ul(li(p("A"))), p("B"), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("cursor in middle item, toggleTaskList → bullet | task | bullet", () => {
		const { commands, view } = makeCommands(threeBullets(), 1);
		commands.toggleTaskList();
		const expected = doc(ul(li(p("A"))), tlist(titem("B")), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("cursor in middle item, toggleHeading → bullet | h1 | bullet", () => {
		const { commands, view } = makeCommands(threeBullets(), 1);
		commands.toggleHeading();
		const expected = doc(ul(li(p("A"))), h1("B"), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("cursor in middle item, toggleBlockquote → bullet | bq | bullet", () => {
		const { commands, view } = makeCommands(threeBullets(), 1);
		commands.toggleBlockquote();
		const expected = doc(ul(li(p("A"))), bq(p("B")), ul(li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("cursor in first item → toggleList off drops the empty before-wrapper", () => {
		const { commands, view } = makeCommands(threeBullets(), 0);
		commands.toggleList();
		const expected = doc(p("A"), ul(li(p("B")), li(p("C"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("cursor in last item → toggleList off drops the empty after-wrapper", () => {
		const { commands, view } = makeCommands(threeBullets(), 2);
		commands.toggleList();
		const expected = doc(ul(li(p("A")), li(p("B"))), p("C"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("multi-paragraph blockquote splits around cursor on toggleHeading", () => {
		const d = doc(bq(p("X"), p("Y"), p("Z")));
		const { commands, view } = makeCommands(d, 1);
		commands.toggleHeading();
		const expected = doc(bq(p("X")), h1("Y"), bq(p("Z")));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});
});

describe("Solution C — cursor preservation", () => {
	it("toggleList preserves the intra-block offset", () => {
		const { commands, view } = makeCommands(doc(p("Hello world")), 0, 6);
		commands.toggleList();
		// The new list_item contains a paragraph whose content starts at the
		// inner-most textblock. The cursor must sit at parentOffset = 6.
		const { $from } = view.state.selection;
		expect($from.parent.type.name).toBe("paragraph");
		expect($from.parentOffset).toBe(6);
		// And the containing structure is bullet_list > list_item > paragraph.
		expect($from.node(-1).type.name).toBe("list_item");
		expect($from.node(-2).type.name).toBe("bullet_list");
	});

	it("toggleTaskList preserves the intra-block offset", () => {
		const { commands, view } = makeCommands(doc(p("Hello world")), 0, 6);
		commands.toggleTaskList();
		const { $from } = view.state.selection;
		expect($from.parent.type.name).toBe("task_list_item");
		expect($from.parentOffset).toBe(6);
	});

	it("toggleHeading on a paragraph keeps the offset", () => {
		const { commands, view } = makeCommands(doc(p("Hello world")), 0, 6);
		commands.toggleHeading();
		const { $from } = view.state.selection;
		expect($from.parent.type.name).toBe("heading");
		expect($from.parentOffset).toBe(6);
	});

	it("toggling off a list keeps the cursor inside the resulting paragraph", () => {
		const { commands, view } = makeCommands(doc(ul(li(p("Hello world")))), 0, 6);
		commands.toggleList();
		const { $from } = view.state.selection;
		expect($from.parent.type.name).toBe("paragraph");
		expect($from.parentOffset).toBe(6);
	});

	it("offset beyond new block content is clamped", () => {
		// Build paragraph "X" (size 1), put cursor at offset 1 (end). Toggle
		// list; the new paragraph still has size 1, so offset 1 is valid and
		// preserved (not 0).
		const { commands, view } = makeCommands(doc(p("X")), 0, 1);
		commands.toggleList();
		const { $from } = view.state.selection;
		expect($from.parentOffset).toBe(1);
	});
});
