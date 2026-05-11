import { createQuickBarCommands } from "@sos/app-note/components/Editor/prosemirror/quickbar-commands.ts";
import { describe, expect, it } from "vitest";
import { bq, doc, h1, li, p, tlist, titem, ul } from "./helpers/builders";
import { asEditorView, createFakeView, createState, findTextPos } from "./helpers/fake-view";

/**
 * Build a fake editor (no plugins, no DOM) with the cursor at `parentOffset`
 * of the `nth` textblock, and the matching QuickBarCommands hooked up.
 */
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

describe("isBoldDisabled / toggleBold", () => {
	it("is enabled in a plain paragraph", () => {
		const { commands } = makeCommands(doc(p("hi")));
		expect(commands.isBoldDisabled()).toBe(false);
	});

	it("is disabled inside an H1", () => {
		const { commands } = makeCommands(doc(h1("title")));
		expect(commands.isBoldDisabled()).toBe(true);
	});

	it("toggleBold is a no-op while disabled (heading)", () => {
		const { commands, view } = makeCommands(doc(h1("title")));
		const before = view.state.doc.toJSON();
		commands.toggleBold();
		expect(view.state.doc.toJSON()).toEqual(before);
	});
});

describe("isCenterDisabled", () => {
	it("is enabled in paragraph and heading", () => {
		expect(makeCommands(doc(p("hi"))).commands.isCenterDisabled()).toBe(false);
		expect(makeCommands(doc(h1("hi"))).commands.isCenterDisabled()).toBe(false);
	});

	it("is disabled inside any wrapper", () => {
		expect(makeCommands(doc(ul(li(p("hi"))))).commands.isCenterDisabled()).toBe(true);
		expect(makeCommands(doc(bq(p("hi")))).commands.isCenterDisabled()).toBe(true);
		expect(makeCommands(doc(tlist(titem("hi")))).commands.isCenterDisabled()).toBe(true);
	});

	it("toggleCenter is a no-op when disabled", () => {
		const { commands, view } = makeCommands(doc(ul(li(p("hi")))));
		const before = view.state.doc.toJSON();
		commands.toggleCenter();
		expect(view.state.doc.toJSON()).toEqual(before);
	});
});

describe("heading + center coexist", () => {
	it("paragraph(center) → toggleHeading keeps center", () => {
		const { commands, view } = makeCommands(doc(p({ align: "center" }, "x")));
		commands.toggleHeading();
		const expected = doc(h1({ align: "center" }, "x"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("heading(center) → toggleHeading produces paragraph(center)", () => {
		const { commands, view } = makeCommands(doc(h1({ align: "center" }, "x")));
		commands.toggleHeading();
		const expected = doc(p({ align: "center" }, "x"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("heading → toggleCenter → heading(center)", () => {
		const { commands, view } = makeCommands(doc(h1("x")));
		commands.toggleCenter();
		const expected = doc(h1({ align: "center" }, "x"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("heading(center) → toggleCenter → heading (no align)", () => {
		const { commands, view } = makeCommands(doc(h1({ align: "center" }, "x")));
		commands.toggleCenter();
		const expected = doc(h1("x"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("isHeadingActive stays true after adding center", () => {
		const { commands } = makeCommands(doc(h1("x")));
		commands.toggleCenter();
		expect(commands.isHeadingActive()).toBe(true);
		expect(commands.isCenterActive()).toBe(true);
	});
});

describe("block-format mutual exclusivity", () => {
	it("heading → toggleList replaces heading with bullet_list", () => {
		const { commands, view } = makeCommands(doc(h1("x")));
		commands.toggleList();
		const expected = doc(ul(li(p("x"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("single-item bullet_list → toggleHeading replaces list with heading", () => {
		const { commands, view } = makeCommands(doc(ul(li(p("x")))));
		commands.toggleHeading();
		const expected = doc(h1("x"));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("heading(center) → toggleList strips center (lists don't carry align)", () => {
		const { commands, view } = makeCommands(doc(h1({ align: "center" }, "x")));
		commands.toggleList();
		const expected = doc(ul(li(p("x"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("paragraph(center) → toggleBlockquote strips center inside blockquote", () => {
		const { commands, view } = makeCommands(doc(p({ align: "center" }, "x")));
		commands.toggleBlockquote();
		const expected = doc(bq(p("x")));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("blockquote → toggleTaskList converts to task_list", () => {
		const { commands, view } = makeCommands(doc(bq(p("x"))));
		commands.toggleTaskList();
		const expected = doc(tlist(titem("x")));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});

	it("task_list → toggleList converts to bullet_list", () => {
		const { commands, view } = makeCommands(doc(tlist(titem("x"))));
		commands.toggleList();
		const expected = doc(ul(li(p("x"))));
		expect(view.state.doc.toJSON()).toEqual(expected.toJSON());
	});
});
