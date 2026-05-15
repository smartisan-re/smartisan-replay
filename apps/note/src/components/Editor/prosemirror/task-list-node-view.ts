import type { Node as PMNode } from "prosemirror-model";
import type { EditorView, NodeView } from "prosemirror-view";

/** Builds the contenteditable DOM used to render a `task_list_item`. */
export function taskListItemNodeView(
	node: PMNode,
	view: EditorView,
	getPos: () => number | undefined,
): NodeView {
	const li = document.createElement("li");
	li.setAttribute("data-checked", node.attrs.checked ? "true" : "false");

	const checkbox = document.createElement("input");
	checkbox.type = "checkbox";
	checkbox.checked = node.attrs.checked;
	checkbox.addEventListener("change", () => {
		const pos = typeof getPos === "function" ? getPos() : undefined;
		if (pos == null) return;
		view.dispatch(
			view.state.tr.setNodeMarkup(pos, undefined, {
				...node.attrs,
				checked: checkbox.checked,
			}),
		);
	});

	const label = document.createElement("label");
	label.contentEditable = "false";
	label.appendChild(checkbox);
	li.appendChild(label);

	const content = document.createElement("div");
	li.appendChild(content);

	return {
		dom: li,
		contentDOM: content,
		update(updatedNode) {
			if (updatedNode.type.name !== "task_list_item") return false;
			checkbox.checked = updatedNode.attrs.checked;
			li.setAttribute("data-checked", updatedNode.attrs.checked ? "true" : "false");
			return true;
		},
	};
}
