// @vitest-environment happy-dom
import { createOpenLinkPlugin } from "@sos/app-note/components/Editor/prosemirror/open-link.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { afterEach, describe, expect, it, vi } from "vitest";
import { doc, p } from "../helpers/builders.ts";

let view: EditorView | undefined;

afterEach(() => {
	view?.destroy();
	view?.dom.remove();
	view = undefined;
	vi.restoreAllMocks();
});

function mountLink(href: string) {
	const link = mySchema.text("Link", [
		mySchema.marks.link!.create({ href }),
		mySchema.marks.strong!.create(),
	]);
	view = new EditorView(document.body, {
		state: EditorState.create({
			doc: doc(p(link)),
			plugins: [createOpenLinkPlugin()],
		}),
	});
	vi.spyOn(view, "posAtCoords").mockReturnValue({ pos: 1, inside: 0 });
	return view.dom.querySelector<HTMLElement>("a strong")!;
}

function clickLink(href: string) {
	const target = mountLink(href);
	const options = { bubbles: true, cancelable: true, detail: 1 };
	target.dispatchEvent(new MouseEvent("mousedown", options));
	target.dispatchEvent(new MouseEvent("mouseup", options));
	const click = new MouseEvent("click", options);
	target.dispatchEvent(click);
	expect(click.defaultPrevented).toBe(true);
}

describe("editor links", () => {
	it("opens a link once when clicking nested bold text", () => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		clickLink("https://example.com/");
		expect(open).toHaveBeenCalledExactlyOnceWith(
			"https://example.com/",
			"_blank",
			"noopener,noreferrer",
		);
	});

	it("opens a link on virtual activation without mouse events", () => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		mountLink("https://example.com/").click();
		expect(open).toHaveBeenCalledTimes(1);
	});

	it("does not open script URLs", () => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		clickLink("javascript:alert(1)");
		expect(open).not.toHaveBeenCalled();
	});
});
