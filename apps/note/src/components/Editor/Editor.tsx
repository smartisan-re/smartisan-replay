import { buildMenuItems } from "@sos/app-note/components/Editor/prosemirror/menu.ts";
import { schema } from "@sos/app-note/components/Editor/prosemirror/schema.ts";
import { QuickBar } from "@sos/app-note/components/Editor/QuickBar";
import { exampleSetup } from "prosemirror-example-setup";
import styleStringExampleSetup from "prosemirror-example-setup/style/style.css?raw";
import { InputRule, inputRules } from "prosemirror-inputrules";
import { keymap } from "prosemirror-keymap";
import { menuBar } from "prosemirror-menu";
import { DOMParser, Schema } from "prosemirror-model";
import { addListNodes } from "prosemirror-schema-list";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import styleStringProsemirror from "prosemirror-view/style/prosemirror.css?inline";
import { type JSX, onCleanup, onMount } from "solid-js";
import styleStringEditor from "./index.scss?inline";

const mySchema = new Schema({
	nodes: addListNodes(schema.spec.nodes, "paragraph block*", "block"),
	marks: schema.spec.marks,
});

export function Editor(props: JSX.HTMLAttributes<HTMLDivElement>) {
	let containerElement: HTMLDivElement | undefined;
	let contentElement: HTMLDivElement | undefined;

	onMount(() => {
		if (!containerElement || !contentElement) return;
		const doc = DOMParser.fromSchema(mySchema).parse(contentElement);
		const view = new EditorView(containerElement, {
			state: EditorState.create({
				doc,
				plugins: [
					inputRules({
						rules: [
							// "- [ ] " → unchecked task list item
							new InputRule(/^\s*-\s*\[\s?\]\s$/, (state, match, start, end) => {
								const taskListItemType = mySchema.nodes.task_list_item;
								const taskListType = mySchema.nodes.task_list;
								const item = taskListItemType.create({ checked: false });
								const list = taskListType.create(null, item);
								return state.tr.replaceWith(start - 1, end, list);
							}),
							// "- [x] " → checked task list item
							new InputRule(/^\s*-\s*\[[xX]\]\s$/, (state, match, start, end) => {
								const taskListItemType = mySchema.nodes.task_list_item;
								const taskListType = mySchema.nodes.task_list;
								const item = taskListItemType.create({ checked: true });
								const list = taskListType.create(null, item);
								return state.tr.replaceWith(start - 1, end, list);
							}),
						],
					}),

					keymap({
						Enter: (state, dispatch) => {
							const { $from, $to } = state.selection;
							const taskListItemType = mySchema.nodes.task_list_item;
							const taskListType = mySchema.nodes.task_list;

							// Check if we're inside a task_list_item
							let itemDepth = -1;
							for (let d = $from.depth; d > 0; d--) {
								if ($from.node(d).type === taskListItemType) {
									itemDepth = d;
									break;
								}
							}
							if (itemDepth === -1) return false;

							const item = $from.node(itemDepth);

							// If the item is empty, lift out of the list (exit task list)
							if (item.content.size === 0) {
								if (!dispatch) return true;
								const itemPos = $from.before(itemDepth);
								const listDepth = itemDepth - 1;
								const list = $from.node(listDepth);
								const listPos = $from.before(listDepth);

								if (list.childCount === 1) {
									// Only item in list: replace the whole list with a paragraph
									const tr = state.tr;
									tr.replaceWith(
										listPos,
										listPos + list.nodeSize,
										mySchema.nodes.paragraph.create(),
									);
									tr.setSelection(state.selection.constructor.near(tr.doc.resolve(listPos + 1)));
									dispatch(tr);
								} else {
									// Multiple items: just lift this item out
									const tr = state.tr;
									const itemEnd = $from.after(itemDepth);
									tr.replaceWith(itemPos, itemEnd, mySchema.nodes.paragraph.create());
									dispatch(tr);
								}
								return true;
							}

							// Non-empty item: split into a new task_list_item
							if (!dispatch) return true;
							const tr = state.tr;
							tr.delete($from.pos, $to.pos);
							const splitPos = tr.mapping.map($from.pos);
							tr.split(splitPos, 1, [{ type: taskListItemType, attrs: { checked: false } }]);
							dispatch(tr);
							return true;
						},
						Backspace: (state, dispatch) => {
							const { $from, empty } = state.selection;
							if (!empty) return false;

							const taskListItemType = mySchema.nodes.task_list_item;

							let itemDepth = -1;
							for (let d = $from.depth; d > 0; d--) {
								if ($from.node(d).type === taskListItemType) {
									itemDepth = d;
									break;
								}
							}
							if (itemDepth === -1) return false;

							// Only handle when cursor is at the start of the item's text
							if ($from.pos !== $from.start(itemDepth)) return false;

							const item = $from.node(itemDepth);
							const itemPos = $from.before(itemDepth);
							const listDepth = itemDepth - 1;
							const list = $from.node(listDepth);
							const listPos = $from.before(listDepth);

							if (!dispatch) return true;
							const tr = state.tr;

							if (list.childCount === 1) {
								// Only item: replace list with paragraph containing item's content
								tr.replaceWith(
									listPos,
									listPos + list.nodeSize,
									mySchema.nodes.paragraph.create(null, item.content),
								);
								tr.setSelection(state.selection.constructor.near(tr.doc.resolve(listPos + 1)));
							} else {
								// Multiple items: convert this item to paragraph before the list
								const itemEnd = $from.after(itemDepth);
								const indexInList = $from.index(listDepth);
								if (indexInList === 0) {
									// First item: insert paragraph before list
									tr.replaceWith(itemPos, itemEnd, []);
									tr.insert(listPos, mySchema.nodes.paragraph.create(null, item.content));
								} else {
									// Other items: replace item with paragraph after the list portion
									tr.replaceWith(itemPos, itemEnd, []);
									// Insert paragraph after the list
									tr.insert(
										tr.mapping.map(listPos + list.nodeSize),
										mySchema.nodes.paragraph.create(null, item.content),
									);
								}
							}
							dispatch(tr);
							return true;
						},
					}),

					...exampleSetup({ schema: mySchema, menuBar: false }),

					menuBar({
						floating: true,
						content: buildMenuItems(mySchema).fullMenu,
					}),
				],
			}),
			nodeViews: {
				task_list_item(node, view, getPos) {
					const li = document.createElement("li");
					li.classList.add("task-list-item");

					const checkbox = document.createElement("input");
					checkbox.type = "checkbox";
					checkbox.classList.add("task-list-item-checkbox");
					checkbox.checked = node.attrs.checked;
					checkbox.setAttribute(
						"aria-label",
						node.attrs.checked ? "Completed task" : "Incomplete task",
					);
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

					const checkboxWrapper = document.createElement("span");
					checkboxWrapper.contentEditable = "false";
					checkboxWrapper.appendChild(checkbox);
					li.appendChild(checkboxWrapper);

					const content = document.createElement("span");
					content.style.outline = "none";
					li.appendChild(content);

					return {
						dom: li,
						contentDOM: content,
						update(updatedNode) {
							if (updatedNode.type.name !== "task_list_item") return false;
							checkbox.checked = updatedNode.attrs.checked;
							checkbox.setAttribute(
								"aria-label",
								updatedNode.attrs.checked ? "Completed task" : "Incomplete task",
							);
							return true;
						},
					};
				},
			},
		});
		onCleanup(() => view.destroy());
	});

	return (
		<div class="background">
			<style>{styleStringEditor}</style>
			<style>{styleStringProsemirror}</style>
			<QuickBar />
			<div ref={(el) => (containerElement = el)} {...props}>
				<div ref={(el) => (contentElement = el)} />
			</div>
		</div>
	);
}
