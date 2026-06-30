// @vitest-environment happy-dom
import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { taskListItemNodeView } from "@sos/app-note/components/Editor/prosemirror/task-list-node-view.ts";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { afterEach, describe, expect, it } from "vitest";
import { doc, tlist, titem } from "../helpers/builders.ts";

let currentView: EditorView | undefined;

afterEach(() => {
	currentView?.destroy();
	currentView = undefined;
});

function mountEditor(initialDoc: ReturnType<typeof doc>): EditorView {
	const state = EditorState.create({ schema: mySchema, doc: initialDoc });
	const view = new EditorView(document.createElement("div"), {
		state,
		nodeViews: { task_list_item: taskListItemNodeView },
	});
	currentView = view;
	return view;
}

describe("taskListItemNodeView", () => {
	it("renders an unchecked task item with the expected DOM shape", () => {
		const view = mountEditor(doc(tlist(titem({ checked: false }, "todo"))));
		const li = view.dom.querySelector("li[data-checked]");
		expect(li).not.toBeNull();
		expect(li?.getAttribute("data-checked")).toBe("false");
		const label = li?.querySelector("label");
		expect(label?.getAttribute("contenteditable")).toBe("false");
		const checkbox = li?.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
		expect(checkbox).not.toBeNull();
		expect(checkbox?.checked).toBe(false);
		expect(li?.querySelector("div")?.textContent).toBe("todo");
	});

	it("renders data-checked='true' for a checked item", () => {
		const view = mountEditor(doc(tlist(titem({ checked: true }, "done"))));
		const li = view.dom.querySelector("li[data-checked]");
		expect(li?.getAttribute("data-checked")).toBe("true");
		const checkbox = li?.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
		expect(checkbox?.checked).toBe(true);
	});

	it("clicking the checkbox dispatches a transaction that flips `checked`", () => {
		const view = mountEditor(doc(tlist(titem({ checked: false }, "x"))));
		const checkbox = view.dom.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
		expect(checkbox).not.toBeNull();
		if (!checkbox) return;

		checkbox.checked = true;
		checkbox.dispatchEvent(new Event("change", { bubbles: true }));

		const item = view.state.doc.firstChild?.firstChild;
		expect(item?.type.name).toBe("task_list_item");
		expect(item?.attrs.checked).toBe(true);
	});

	it("external attribute change is reflected in DOM via `update`", () => {
		const view = mountEditor(doc(tlist(titem({ checked: false }, "x"))));
		const li = view.dom.querySelector("li[data-checked]");
		expect(li?.getAttribute("data-checked")).toBe("false");

		// Find the task_list_item's absolute position. doc → task_list → item
		// task_list is at pos 0; its content starts at pos 1; first item at 1.
		const itemPos = 1;
		const newAttrs = { ...view.state.doc.firstChild!.firstChild!.attrs, checked: true };
		view.dispatch(view.state.tr.setNodeMarkup(itemPos, undefined, newAttrs));

		expect(li?.getAttribute("data-checked")).toBe("true");
		const checkbox = li?.querySelector('input[type="checkbox"]') as HTMLInputElement | null;
		expect(checkbox?.checked).toBe(true);
	});
});
