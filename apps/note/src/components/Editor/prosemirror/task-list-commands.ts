import type { NodeType } from "prosemirror-model";
import { type Command, TextSelection } from "prosemirror-state";

export interface TaskListCommandDeps {
	taskListItemType: NodeType;
	paragraphType: NodeType;
}

/**
 * Enter handler that splits a non-empty task_list_item into a new item, or
 * exits the list when the current item is empty. Designed to be composed
 * into the main Enter chain via `chainCommands`.
 */
export function createTaskListEnterCommand(deps: TaskListCommandDeps): Command {
	const { taskListItemType, paragraphType } = deps;
	return (state, dispatch) => {
		const { $from, $to } = state.selection;

		let itemDepth = -1;
		for (let d = $from.depth; d > 0; d--) {
			if ($from.node(d).type === taskListItemType) {
				itemDepth = d;
				break;
			}
		}
		if (itemDepth === -1) return false;

		const item = $from.node(itemDepth);

		// Empty item → exit the task list.
		if (item.content.size === 0) {
			if (!dispatch) return true;
			const itemPos = $from.before(itemDepth);
			const listDepth = itemDepth - 1;
			const list = $from.node(listDepth);
			const listPos = $from.before(listDepth);

			if (list.childCount === 1) {
				const tr = state.tr;
				tr.replaceWith(listPos, listPos + list.nodeSize, paragraphType.create());
				tr.setSelection(TextSelection.near(tr.doc.resolve(listPos + 1)));
				dispatch(tr);
			} else {
				const tr = state.tr;
				const itemEnd = $from.after(itemDepth);
				tr.replaceWith(itemPos, itemEnd, paragraphType.create());
				dispatch(tr);
			}
			return true;
		}

		// Non-empty item → split into a new task_list_item.
		if (!dispatch) return true;
		const tr = state.tr;
		tr.delete($from.pos, $to.pos);
		const splitPos = tr.mapping.map($from.pos);
		tr.split(splitPos, 1, [{ type: taskListItemType, attrs: { checked: false } }]);
		dispatch(tr);
		return true;
	};
}

/**
 * Backspace handler that converts the current task_list_item to a paragraph
 * when the cursor is at the very start of the item.
 */
export function createTaskListBackspaceCommand(deps: TaskListCommandDeps): Command {
	const { taskListItemType, paragraphType } = deps;
	return (state, dispatch) => {
		const { $from, empty } = state.selection;
		if (!empty) return false;

		let itemDepth = -1;
		for (let d = $from.depth; d > 0; d--) {
			if ($from.node(d).type === taskListItemType) {
				itemDepth = d;
				break;
			}
		}
		if (itemDepth === -1) return false;
		if ($from.pos !== $from.start(itemDepth)) return false;

		const item = $from.node(itemDepth);
		const itemPos = $from.before(itemDepth);
		const listDepth = itemDepth - 1;
		const list = $from.node(listDepth);
		const listPos = $from.before(listDepth);

		if (!dispatch) return true;
		const tr = state.tr;

		if (list.childCount === 1) {
			tr.replaceWith(listPos, listPos + list.nodeSize, paragraphType.create(null, item.content));
			tr.setSelection(TextSelection.near(tr.doc.resolve(listPos + 1)));
		} else {
			const itemEnd = $from.after(itemDepth);
			const indexInList = $from.index(listDepth);
			if (indexInList === 0) {
				tr.replaceWith(itemPos, itemEnd, []);
				tr.insert(listPos, paragraphType.create(null, item.content));
			} else {
				tr.replaceWith(itemPos, itemEnd, []);
				tr.insert(
					tr.mapping.map(listPos + list.nodeSize),
					paragraphType.create(null, item.content),
				);
			}
		}
		dispatch(tr);
		return true;
	};
}
