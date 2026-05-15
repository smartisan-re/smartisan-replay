import type { QuickBarCommands } from "@sos/app-note/components/Editor/QuickBar";
import { baseKeymap, chainCommands, exitCode } from "prosemirror-commands";
import { redo, undo } from "prosemirror-history";
import { undoInputRule } from "prosemirror-inputrules";
import { keymap } from "prosemirror-keymap";
import type { NodeType } from "prosemirror-model";
import { splitListItem } from "prosemirror-schema-list";
import { type Command, type Plugin, TextSelection, type Transaction } from "prosemirror-state";

const IS_MAC = typeof navigator !== "undefined" && /Mac|iP(hone|[oa]d)/.test(navigator.platform);

/**
 * Translate a QuickBarCommands setter into a ProseMirror `Command`. The
 * setter expects the view to already be in sync (it dispatches transactions
 * itself), so the returned command merely delegates and reports success.
 */
function asCommand(toggle: () => void, isActive?: () => boolean): Command {
	return (_state, dispatch) => {
		if (!dispatch) return true;
		toggle();
		// Suppress the "no change" case from cascading down the chain so that
		// QuickBar-driven toggles take precedence even when they're a no-op
		// (e.g. toggleBold while disabled).
		void isActive;
		return true;
	};
}

/**
 * Wrap `undoInputRule` so that after the rule's effect is reverted, the
 * caret lands at the end of the restored textblock — i.e. exactly where the
 * user was right before they typed the trigger character.
 *
 * The default `undoInputRule` relies on ProseMirror's automatic selection
 * mapping through the inverse steps. For standard wrapping/textblock rules
 * (e.g. `# `, `- `, `> `, `1. `) the inverse simply re-inserts the matched
 * markdown trigger inside the same textblock, and the mapped cursor
 * correctly lands at the end of that re-inserted text. But for the task-list
 * rule we replace the *whole* textblock with a `task_list` node, so the
 * original caret (inside `task_list_item` content) falls inside the inverse
 * step's deleted range. ProseMirror then maps it to the position right
 * after the restored paragraph — which, in a multi-block doc, is the start
 * of the following textblock (still a valid `TextSelection`, just on the
 * wrong line).
 *
 * Detection: a legitimate "trigger re-inserted" caret always has
 * `parentOffset >= triggerLength >= 1`. So a mapped position whose parent
 * isn't a textblock, or whose `parentOffset === 0`, is the symptom of a
 * structurally-restructured undo, and we walk backwards for the nearest
 * textblock content position to re-anchor to its end.
 */
export const undoInputRuleWithCaretAtEnd: Command = (state, dispatch, view) => {
	if (!dispatch) return undoInputRule(state, undefined, view);

	let captured: Transaction | undefined;
	const handled = undoInputRule(
		state,
		(tr) => {
			captured = tr;
		},
		view,
	);
	if (!handled || !captured) return handled;

	const $pos = captured.doc.resolve(captured.selection.from);
	const insideTextblock = $pos.parent.isTextblock && $pos.parentOffset > 0;
	if (!insideTextblock) {
		for (let p = $pos.pos - 1; p > 0; p--) {
			const $p = captured.doc.resolve(p);
			if ($p.parent.isTextblock) {
				captured.setSelection(TextSelection.create(captured.doc, p));
				break;
			}
		}
	}

	dispatch(captured);
	return true;
};

/**
 * Build the editor's keymap plugins.
 *
 * Format-changing shortcuts route through the same `QuickBarCommands` used
 * by the toolbar so that mutual-exclusivity rules, Solution-C splitting and
 * align stripping behave identically whether the user clicks or types the
 * shortcut.
 */
export function createKeymapPlugins(opts: {
	commands: QuickBarCommands;
	hardBreakType?: NodeType;
	listItemType?: NodeType;
	taskListEnter?: Command;
	taskListBackspace?: Command;
}): Plugin[] {
	const { commands, hardBreakType, listItemType, taskListEnter, taskListBackspace } = opts;

	const formatKeys: Record<string, Command> = {
		"Mod-b": asCommand(commands.toggleBold),
		"Mod-B": asCommand(commands.toggleBold),
		"Shift-Ctrl-1": asCommand(commands.toggleHeading),
		// `Shift-Ctrl-0` is the example-setup "make this a plain paragraph"
		// shortcut. We keep that semantic: if the current block is an H1, it
		// becomes a paragraph; otherwise nothing happens.
		"Shift-Ctrl-0": (_state, dispatch) => {
			if (!commands.isHeadingActive()) return false;
			if (!dispatch) return true;
			commands.toggleHeading();
			return true;
		},
		"Shift-Ctrl-7": asCommand(commands.toggleTaskList),
		"Shift-Ctrl-8": asCommand(commands.toggleList),
		"Ctrl->": asCommand(commands.toggleBlockquote),
	};

	const enterCommands: Command[] = [];
	if (taskListEnter) enterCommands.push(taskListEnter);
	if (listItemType) enterCommands.push(splitListItem(listItemType));

	const backspaceCommands: Command[] = [undoInputRuleWithCaretAtEnd];
	if (taskListBackspace) backspaceCommands.push(taskListBackspace);

	const editingKeys: Record<string, Command> = {
		"Mod-z": undo,
		"Shift-Mod-z": redo,
		...(IS_MAC ? {} : { "Mod-y": redo }),
		Enter: chainCommands(...enterCommands, baseKeymap.Enter ?? (() => false)),
		Backspace: chainCommands(...backspaceCommands, baseKeymap.Backspace ?? (() => false)),
	};

	if (hardBreakType) {
		const insertHardBreak: Command = chainCommands(exitCode, (state, dispatch) => {
			if (dispatch) {
				dispatch(state.tr.replaceSelectionWith(hardBreakType.create()).scrollIntoView());
			}
			return true;
		});
		editingKeys["Mod-Enter"] = insertHardBreak;
		editingKeys["Shift-Enter"] = insertHardBreak;
		if (IS_MAC) editingKeys["Ctrl-Enter"] = insertHardBreak;
	}

	return [
		keymap(formatKeys),
		keymap(editingKeys),
		// Fallback for everything baseKeymap covers (arrow keys at boundaries,
		// Delete, etc.) that we haven't already overridden above.
		keymap(baseKeymap),
	];
}
