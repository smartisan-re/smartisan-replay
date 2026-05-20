import type { QuickBarCommands } from "@sos/app-note/components/Editor/QuickBar";
import {
	baseKeymap,
	chainCommands,
	exitCode,
	joinTextblockBackward,
	selectTextblockEnd,
	selectTextblockStart,
} from "prosemirror-commands";
import { redo, undo } from "prosemirror-history";
import { undoInputRule } from "prosemirror-inputrules";
import { keymap } from "prosemirror-keymap";
import type { NodeType } from "prosemirror-model";
import { liftListItem, splitListItem } from "prosemirror-schema-list";
import { type Command, type Plugin, TextSelection, type Transaction } from "prosemirror-state";

/**
 * Backspace at the *start* of a top-level textblock whose previous sibling
 * is a list should merge into the *text* of the list's last leaf textblock
 * (via `joinTextblockBackward`) rather than nesting the current block into
 * the last list item (`joinBackward`'s default).
 *
 * Without this, the lift produced by `liftListItemAtStart` would be undone
 * on the very next Backspace press — the empty paragraph would be re-
 * absorbed as a second `<p>` inside the previous `<li>`, causing repeated
 * Backspace to toggle between list and paragraph.
 */
const JOIN_TEXT_INTO_PREV_LIST_TYPES = new Set(["bullet_list", "ordered_list", "task_list"]);
const joinTextIntoPreviousList: Command = (state, dispatch, view) => {
	const sel = state.selection;
	if (!(sel instanceof TextSelection) || !sel.empty) return false;
	const { $from } = sel;
	if ($from.parentOffset !== 0 || $from.depth !== 1) return false;
	const $before = state.doc.resolve($from.before(1));
	const prev = $before.nodeBefore;
	if (!prev || !JOIN_TEXT_INTO_PREV_LIST_TYPES.has(prev.type.name)) return false;
	return joinTextblockBackward(state, dispatch, view);
};

/**
 * Backspace at the *start* of a list item should lift the item out of the
 * list rather than join it into the previous item's content (the default
 * `joinBackward` behaviour). This matches Tiptap / Notion / Google Docs
 * and avoids the confusing case where the user's empty new line ends up
 * absorbed as a second paragraph of the previous bullet.
 */
function liftListItemAtStart(itemType: NodeType): Command {
	return (state, dispatch) => {
		const sel = state.selection;
		if (!(sel instanceof TextSelection) || !sel.empty) return false;
		const { $from } = sel;
		if ($from.parentOffset !== 0) return false;
		for (let d = $from.depth; d > 0; d--) {
			if ($from.node(d).type === itemType) {
				return liftListItem(itemType)(state, dispatch);
			}
		}
		return false;
	};
}

const IS_MAC = typeof navigator !== "undefined" && /Mac|iP(hone|[oa]d)/.test(navigator.platform);

/**
 * Move (or extend) the DOM selection to the start/end of the current visual
 * line, mirroring the platform-native behaviour of `Cmd+←` / `Cmd+→` on
 * macOS. Returns `false` when there is no usable DOM selection or the
 * browser lacks `Selection.modify`, so the chain can fall back to
 * textblock-boundary commands.
 *
 * `alter`:
 *   - `"move"`  → Home/End: collapse selection to the boundary.
 *   - `"extend"` → Shift+Home/Shift+End: extend the existing selection.
 */
function visualLineBoundary(direction: "left" | "right", alter: "move" | "extend"): Command {
	return (_state, _dispatch, view) => {
		if (!view) return false;
		const sel = view.dom.ownerDocument?.getSelection();
		if (!sel || typeof sel.modify !== "function") return false;
		// Selection.modify directly mutates the DOM selection; ProseMirror's
		// selectionchange handler will then sync it back into editor state on
		// the next tick, so we don't dispatch a transaction here.
		sel.modify(alter, direction, "lineboundary");
		return true;
	};
}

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
	if (listItemType) backspaceCommands.push(liftListItemAtStart(listItemType));
	backspaceCommands.push(joinTextIntoPreviousList);

	const editingKeys: Record<string, Command> = {
		"Mod-z": undo,
		"Shift-Mod-z": redo,
		...(IS_MAC ? {} : { "Mod-y": redo }),
		Enter: chainCommands(...enterCommands, baseKeymap.Enter ?? (() => false)),
		Backspace: chainCommands(...backspaceCommands, baseKeymap.Backspace ?? (() => false)),

		// Home / End — macOS doesn't bind these to caret movement in
		// contenteditable by default (they scroll the document, like Fn+←/→).
		// We bind them to visual-line-boundary motion via the DOM Selection
		// API so they behave like Cmd+←/→. Shift variants extend the
		// selection. Falls back to textblock-boundary motion if the browser
		// doesn't support `Selection.modify`.
		Home: chainCommands(visualLineBoundary("left", "move"), selectTextblockStart),
		End: chainCommands(visualLineBoundary("right", "move"), selectTextblockEnd),
		"Shift-Home": chainCommands(visualLineBoundary("left", "extend"), selectTextblockStart),
		"Shift-End": chainCommands(visualLineBoundary("right", "extend"), selectTextblockEnd),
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
