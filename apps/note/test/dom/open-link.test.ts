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

function mountLink(href: string, nativeLink = false) {
	const link = mySchema.text("Link", [
		mySchema.marks.link!.create({ href, nativeLink }),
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

function clickLink(target: HTMLElement) {
	const options = { bubbles: true, cancelable: true, detail: 1 };
	target.dispatchEvent(new MouseEvent("mousedown", options));
	target.dispatchEvent(new MouseEvent("mouseup", options));
	const click = new MouseEvent("click", options);
	target.dispatchEvent(click);
	return click;
}

describe("editor links", () => {
	it("opens a link once when clicking nested bold text", () => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const click = clickLink(mountLink("https://example.com/"));
		expect(click.defaultPrevented).toBe(true);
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

	it("leaves native links to the host after ProseMirror handles mouseup", () => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const target = mountLink("/app-store/community", true).closest("a")!;
		let prevented: boolean | undefined;
		document.addEventListener(
			"click",
			(event) => {
				prevented = event.defaultPrevented;
				event.preventDefault();
			},
			{ once: true },
		);
		clickLink(target);
		expect(prevented).toBe(false);
		expect(open).not.toHaveBeenCalled();
	});

	it.each([false, true])("does not open script URLs with nativeLink=%s", (nativeLink) => {
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		const click = clickLink(mountLink("javascript:alert(1)", nativeLink));
		expect(click.defaultPrevented).toBe(true);
		expect(open).not.toHaveBeenCalled();
	});
});
