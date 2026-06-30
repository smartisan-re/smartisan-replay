import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import type { Node as PMNode } from "prosemirror-model";
import { EditorState, type Plugin, TextSelection, type Transaction } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";

/**
 * Create an `EditorState` with the cursor placed at the given absolute
 * document position. Use `findTextPos` to compute that position from a doc
 * tree if you don't want to count by hand.
 */
export function createState(doc: PMNode, cursorPos: number, plugins: Plugin[] = []): EditorState {
	const state = EditorState.create({
		schema: mySchema,
		doc,
		plugins,
	});
	return state.apply(state.tr.setSelection(TextSelection.create(state.doc, cursorPos)));
}

/**
 * Find the document position corresponding to `parentOffset` inside the
 * `nth` textblock (in document order) of `doc`. Returns the absolute doc
 * position suitable for `TextSelection.create`.
 */
export function findTextPos(doc: PMNode, nth: number, parentOffset = 0): number {
	let count = 0;
	let result = -1;
	doc.descendants((node, pos) => {
		if (result !== -1) return false;
		if (node.isTextblock) {
			if (count === nth) {
				result = pos + 1 + Math.min(parentOffset, node.content.size);
				return false;
			}
			count++;
		}
		return true;
	});
	if (result === -1) throw new Error(`No textblock #${nth} found in doc`);
	return result;
}

/**
 * Minimal `EditorView` stand-in suitable for `createQuickBarCommands`. It
 * just keeps a mutable `state` reference and applies transactions via
 * `state.apply(tr)` so plugin `appendTransaction`s run.
 */
export interface FakeView {
	state: EditorState;
	dispatch(tr: Transaction): void;
	focus(): void;
	endOfTextblock(dir: "up" | "down" | "left" | "right" | "forward" | "backward"): boolean;
}

export function createFakeView(initial: EditorState): FakeView {
	const view: FakeView = {
		state: initial,
		dispatch(tr) {
			view.state = view.state.apply(tr);
		},
		focus() {},
		// Stub for `prosemirror-commands`' `atBlockStart` / `atBlockEnd`
		// helpers. They fall back to checking `$cursor.parentOffset` when no
		// view is provided, but the keymap plugin always passes the view in,
		// so we approximate with the same offset-based check headlessly.
		endOfTextblock(dir) {
			const sel = view.state.selection;
			const $cursor = sel instanceof TextSelection && sel.empty ? (sel.$cursor ?? sel.$from) : null;
			if (!$cursor) return false;
			if (dir === "backward" || dir === "up" || dir === "left") {
				return $cursor.parentOffset === 0;
			}
			return $cursor.parentOffset === $cursor.parent.content.size;
		},
	};
	return view;
}

/** Cast helper: `createQuickBarCommands` only uses a tiny subset of EditorView. */
export function asEditorView(v: FakeView): EditorView {
	return v as unknown as EditorView;
}
