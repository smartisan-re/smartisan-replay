// @vitest-environment happy-dom
import { createOpenLinkPlugin } from "@sos/app-note/components/Editor/prosemirror/open-link.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { getBuiltinNoteDocument } from "@sos/app-note/documents";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { afterEach, describe, expect, it, vi } from "vitest";

let view: EditorView | undefined;

afterEach(() => {
	view?.destroy();
	view?.dom.remove();
	view = undefined;
	vi.restoreAllMocks();
});

function mountAboutProject() {
	const note = getBuiltinNoteDocument("about-project");
	expect(note).toBeDefined();
	const doc = mySchema.nodeFromJSON(note!.doc);
	doc.check();
	view = new EditorView(document.body, {
		state: EditorState.create({ doc, plugins: [createOpenLinkPlugin()] }),
	});
	const link = view.dom.querySelector("a")!;
	expect(link.textContent).toBe("GitHub");
	expect(link.href).toBe("https://github.com/smartisan-re/smartisan-replay");
	return { view, link };
}

describe("editor links", () => {
	it.each(["ctrlKey", "metaKey"] as const)("opens the project with %s + click", (modifier) => {
		const { view, link } = mountAboutProject();
		const originalDoc = view.state.doc;
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const event = new MouseEvent("click", {
			bubbles: true,
			cancelable: true,
			[modifier]: true,
		});
		link.dispatchEvent(event);

		expect(open).toHaveBeenCalledExactlyOnceWith(
			"https://github.com/smartisan-re/smartisan-replay",
			"_blank",
			"noopener,noreferrer",
		);
		expect(event.defaultPrevented).toBe(true);
		expect(view.state.doc).toBe(originalDoc);
	});

	it("leaves ordinary clicks available for editing", () => {
		const { link } = mountAboutProject();
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const event = new MouseEvent("click", { bubbles: true, cancelable: true });
		link.dispatchEvent(event);

		expect(open).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(false);
	});

	it("opens a link when clicking nested formatting", () => {
		const { view } = mountAboutProject();
		let linkPos = 0;
		view.state.doc.descendants((node, pos) => {
			if (node.isText && node.text === "GitHub") linkPos = pos;
		});
		view.dispatch(
			view.state.tr.addMark(linkPos, linkPos + "GitHub".length, mySchema.marks.strong!.create()),
		);
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		view.dom
			.querySelector("a strong")!
			.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true }));

		expect(open).toHaveBeenCalledTimes(1);
	});

	it("does not open ordinary text with a modifier", () => {
		const { view } = mountAboutProject();
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		view.dom
			.querySelector("h1")!
			.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));

		expect(open).not.toHaveBeenCalled();
	});

	it("does not execute script URLs", () => {
		const { link } = mountAboutProject();
		link.href = "javascript:alert(1)";
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const event = new MouseEvent("click", { bubbles: true, cancelable: true, ctrlKey: true });
		link.dispatchEvent(event);

		expect(open).not.toHaveBeenCalled();
		expect(event.defaultPrevented).toBe(true);
	});
});
