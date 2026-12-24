// @vitest-environment happy-dom
import classes from "@sos/app-note/components/Editor/prosemirror.module.scss";
import { autospacePlugin } from "@sos/app-note/components/Editor/prosemirror/autospace.ts";
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { EditorState, TextSelection } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { afterEach, describe, expect, it } from "vitest";
import { doc, p } from "../helpers/builders.ts";

let view: EditorView | undefined;
const autospaceSelector = `.${classes.textAutospace}`;

afterEach(() => {
	view?.destroy();
	view?.dom.remove();
	view = undefined;
});

function mountEditor() {
	const link = mySchema.text("GitHub", [
		mySchema.marks.link!.create({ href: "https://github.com/smartisan-re/smartisan-replay" }),
	]);
	view = new EditorView(document.body, {
		state: EditorState.create({
			doc: doc(p("在", link, "上")),
			plugins: [autospacePlugin],
		}),
	});
	return view;
}

describe("autospace in the editor", () => {
	it("renders both boundary decorations without changing the link text", () => {
		const view = mountEditor();
		expect(
			Array.from(view.dom.querySelectorAll(autospaceSelector), (el) => el.textContent),
		).toEqual(["在", "b"]);
		const link = view.dom.querySelector("a")!;
		expect(link.textContent).toBe("GitHub");
	});

	it("copies spaces inside the selection but outside the link", () => {
		const view = mountEditor();
		const original = view.state.doc;
		view.dispatch(view.state.tr.setSelection(TextSelection.create(original, 2, 9)));
		const clipboardData = new DataTransfer();
		view.dom.dispatchEvent(new ClipboardEvent("copy", { clipboardData, cancelable: true }));

		expect(clipboardData.getData("text/plain")).toBe("GitHub 上");
		const html = new DOMParser().parseFromString(clipboardData.getData("text/html"), "text/html");
		expect(html.querySelector("a")?.textContent).toBe("GitHub");
		expect(html.body.textContent).toBe("GitHub 上");
		expect(view.state.doc).toBe(original);
	});
});
