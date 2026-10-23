// @vitest-environment happy-dom
import { autospacePlugin } from "@sos/app-note/components/Editor/prosemirror/autospace.ts";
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
	vi.unstubAllGlobals();
});

function mountEditor() {
	const link = mySchema.text("GitHub", [
		mySchema.marks.link!.create({ href: "https://github.com/smartisan-re/smartisan-replay" }),
	]);
	view = new EditorView(document.body, {
		state: EditorState.create({
			doc: doc(p("在", link, "上")),
			plugins: [autospacePlugin, createOpenLinkPlugin()],
		}),
	});
	return view;
}

describe("autospace in the editor", () => {
	it("renders both boundary decorations and keeps the link clickable", () => {
		const view = mountEditor();
		expect(
			Array.from(view.dom.querySelectorAll(".text-autospace"), (el) => el.textContent),
		).toEqual(["在", "b"]);
		const link = view.dom.querySelector("a")!;
		expect(link.textContent).toBe("GitHub");
		const open = vi.spyOn(window, "open").mockReturnValue(null);
		link
			.querySelector(".text-autospace")!
			.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, metaKey: true }));
		expect(open).toHaveBeenCalledExactlyOnceWith(
			"https://github.com/smartisan-re/smartisan-replay",
			"_blank",
			"noopener,noreferrer",
		);
	});

	it("refreshes on compositionend without duplicating decorations", () => {
		const callbacks: FrameRequestCallback[] = [];
		vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
			callbacks.push(callback);
			return callbacks.length;
		});
		const view = mountEditor();
		const dispatch = vi.spyOn(view, "dispatch");
		view.dom.dispatchEvent(new Event("compositionend", { bubbles: true }));
		expect(callbacks).toHaveLength(1);
		callbacks[0]!(0);
		expect(dispatch).toHaveBeenCalledTimes(1);
		expect(autospacePlugin.getState(view.state)!.find()).toHaveLength(2);
		expect(
			Array.from(view.dom.querySelectorAll(".text-autospace"), (el) => el.textContent),
		).toEqual(["在", "b"]);
	});
});
