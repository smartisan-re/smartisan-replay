import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import type { QuickBarCommands } from "@sos/app-note/components/Editor/QuickBar";
import { toggleMark } from "prosemirror-commands";
import type { MarkType, Node as PMNode, NodeType } from "prosemirror-model";
import { Fragment } from "prosemirror-model";
import { type EditorState, TextSelection, type Transaction } from "prosemirror-state";
import type { EditorView } from "prosemirror-view";

// ---- Schema accessors -------------------------------------------------------

const headingType = (): NodeType => mySchema.nodes.heading!;
const paragraphType = (): NodeType => mySchema.nodes.paragraph!;
const blockquoteType = (): NodeType => mySchema.nodes.blockquote!;
const bulletListType = (): NodeType | undefined => mySchema.nodes.bullet_list;
const listItemType = (): NodeType | undefined => mySchema.nodes.list_item;
const taskListType = (): NodeType => mySchema.nodes.task_list!;
const taskListItemType = (): NodeType => mySchema.nodes.task_list_item!;
const strongMark = (): MarkType => mySchema.marks.strong!;

// ---- Selection introspection ------------------------------------------------

/**
 * Information about the textblock the cursor sits in and the outermost block
 * wrapper (bullet_list / blockquote / task_list) containing it, if any.
 *
 * When inside a wrapper, `rangeFrom` / `rangeTo` describe the slice of the
 * document covered by the wrapper, `wrapperNode` is the wrapper itself, and
 * `itemIndex` is the position (within the wrapper's children) of the item
 * containing the cursor. This is what we need to "split the wrapper around
 * the current item" — see `replaceCurrentBlock`.
 *
 * When not inside a wrapper, `rangeFrom` / `rangeTo` cover just the textblock
 * and `wrapperNode` is null.
 */
interface BlockInfo {
	textblock: PMNode;
	textblockDepth: number;
	rangeFrom: number;
	rangeTo: number;
	wrapperNode: PMNode | null;
	itemIndex: number;
	isHeading: boolean;
	isInBulletList: boolean;
	isInBlockquote: boolean;
	isInTaskList: boolean;
	isInAnyWrapper: boolean;
}

function getBlockInfo(state: EditorState): BlockInfo | null {
	const { $from } = state.selection;
	// Non-textblock selections (NodeSelection on a block node like a figure,
	// or a GapCursor between top-level blocks) have no surrounding textblock
	// to inspect. Return null so the QuickBar treats every block format as
	// inactive and every toggle as a no-op, instead of attempting
	// `$from.before(0)` which throws "There is no position before the
	// top-level node".
	if (!$from.parent.isTextblock || $from.depth === 0) return null;
	const textblock = $from.parent;
	const textblockDepth = $from.depth;

	const bullet = bulletListType();
	const bq = blockquoteType();
	const tlist = taskListType();

	let outermostDepth = textblockDepth;
	let isInBulletList = false;
	let isInBlockquote = false;
	let isInTaskList = false;
	for (let d = textblockDepth - 1; d >= 1; d--) {
		const t = $from.node(d).type;
		if (t === bullet) {
			isInBulletList = true;
			outermostDepth = d;
		} else if (t === bq) {
			isInBlockquote = true;
			outermostDepth = d;
		} else if (t === tlist) {
			isInTaskList = true;
			outermostDepth = d;
		}
	}

	const isInAnyWrapper = isInBulletList || isInBlockquote || isInTaskList;
	const wrapperNode = isInAnyWrapper ? $from.node(outermostDepth) : null;
	const itemIndex = isInAnyWrapper ? $from.index(outermostDepth) : 0;

	return {
		textblock,
		textblockDepth,
		rangeFrom: $from.before(outermostDepth),
		rangeTo: $from.after(outermostDepth),
		wrapperNode,
		itemIndex,
		isHeading: textblock.type === headingType() && textblock.attrs.level === 1,
		isInBulletList,
		isInBlockquote,
		isInTaskList,
		isInAnyWrapper,
	};
}

function isMarkActive(state: EditorState, type: MarkType): boolean {
	const { from, $from, to, empty } = state.selection;
	if (empty) return !!type.isInSet(state.storedMarks || $from.marks());
	return state.doc.rangeHasMark(from, to, type);
}

// ---- Replacement builders ---------------------------------------------------

/** Build a paragraph carrying `info.textblock`'s inline content. */
function buildParagraph(info: BlockInfo, opts: { keepAlign?: boolean } = {}): PMNode {
	const align = opts.keepAlign ? (info.textblock.attrs.align ?? null) : null;
	return paragraphType().create({ align }, info.textblock.content);
}

/** Build a heading (level 1) carrying `info.textblock`'s inline content. */
function buildHeading(info: BlockInfo): PMNode {
	return headingType().create(
		{ level: 1, align: info.textblock.attrs.align ?? null },
		info.textblock.content,
	);
}

/** Wrap the textblock's inline content in `bullet_list > list_item > paragraph`. */
function buildBulletList(info: BlockInfo): PMNode | null {
	const list = bulletListType();
	const item = listItemType();
	if (!list || !item) return null;
	const para = paragraphType().create({ align: null }, info.textblock.content);
	return list.create(null, item.create(null, para));
}

/** Wrap the textblock's inline content in `blockquote > paragraph`. */
function buildBlockquote(info: BlockInfo): PMNode {
	const para = paragraphType().create({ align: null }, info.textblock.content);
	return blockquoteType().create(null, para);
}

/** Wrap the textblock's inline content in `task_list > task_list_item`. */
function buildTaskList(info: BlockInfo): PMNode {
	const item = taskListItemType().create({ checked: false }, info.textblock.content);
	return taskListType().create(null, item);
}

// ---- Public factory ---------------------------------------------------------

/**
 * Build a `QuickBarCommands` object bound to a live EditorView accessor.
 *
 * Mutual-exclusion rules implemented here:
 *  - Heading / bullet_list / blockquote / task_list are mutually exclusive
 *    block formats. Toggling one on always replaces the outermost current
 *    block wrapper rather than nesting inside it.
 *  - Center alignment may coexist only with heading and plain paragraph;
 *    activating any wrapper format strips the `align` attribute.
 *  - Bold is implicit in headings, so the bold toggle is disabled while a
 *    heading is active.
 *  - Center is disabled while inside a wrapper format.
 */
export function createQuickBarCommands(
	getView: () => EditorView | undefined,
	getState: () => EditorState | undefined,
): QuickBarCommands {
	function dispatchCommand(
		cmd: (state: EditorState, dispatch: (tr: Transaction) => void) => boolean,
	) {
		const view = getView();
		if (!view) return;
		cmd(view.state, view.dispatch.bind(view));
		view.focus();
	}

	/**
	 * Replace the current block with `replacement`, preserving siblings.
	 *
	 * When the cursor is inside a wrapper (bullet_list / blockquote /
	 * task_list), we split the wrapper around the current item: the items
	 * before it stay in a clone of the original wrapper, the current item is
	 * replaced by `replacement`, and the items after it stay in another clone.
	 * Adjacent same-type wrappers will subsequently be merged by the
	 * auto-merge-lists plugin.
	 *
	 * When the cursor is in a top-level textblock, the textblock is replaced
	 * directly.
	 *
	 * The cursor is restored at the same intra-textblock offset inside the
	 * (first textblock of the) replacement so the user can immediately toggle
	 * the format off again.
	 */
	function replaceCurrentBlock(replacement: PMNode | null) {
		const view = getView();
		if (!view || !replacement) return;
		const state = view.state;
		const info = getBlockInfo(state);
		if (!info) return;
		const parentOffset = state.selection.$from.parentOffset;

		// Build the slice that will replace [info.rangeFrom, info.rangeTo].
		let content: PMNode | PMNode[];
		let replacementStartInDoc: number;

		if (info.wrapperNode) {
			const wrapper = info.wrapperNode;
			const before: PMNode[] = [];
			for (let i = 0; i < info.itemIndex; i++) before.push(wrapper.child(i));
			const after: PMNode[] = [];
			for (let i = info.itemIndex + 1; i < wrapper.childCount; i++) {
				after.push(wrapper.child(i));
			}

			const sequence: PMNode[] = [];
			let replacementOffset = 0;
			if (before.length > 0) {
				const beforeWrapper = wrapper.type.create(wrapper.attrs, Fragment.fromArray(before));
				sequence.push(beforeWrapper);
				replacementOffset = beforeWrapper.nodeSize;
			}
			sequence.push(replacement);
			if (after.length > 0) {
				const afterWrapper = wrapper.type.create(wrapper.attrs, Fragment.fromArray(after));
				sequence.push(afterWrapper);
			}

			content = sequence;
			replacementStartInDoc = info.rangeFrom + replacementOffset;
		} else {
			content = replacement;
			replacementStartInDoc = info.rangeFrom;
		}

		const tr = state.tr.replaceWith(info.rangeFrom, info.rangeTo, content);

		// Locate the first textblock inside `replacement` so we can put the
		// cursor at the same intra-block offset where it was before.
		let firstTextblockBefore = -1;
		let firstTextblockSize = 0;
		if (replacement.isTextblock) {
			firstTextblockBefore = replacementStartInDoc;
			firstTextblockSize = replacement.content.size;
		} else {
			replacement.descendants((node, pos) => {
				if (firstTextblockBefore !== -1) return false;
				if (node.isTextblock) {
					firstTextblockBefore = replacementStartInDoc + 1 + pos;
					firstTextblockSize = node.content.size;
					return false;
				}
				return true;
			});
		}

		if (firstTextblockBefore !== -1) {
			const contentStart = firstTextblockBefore + 1;
			const cursorPos = contentStart + Math.min(parentOffset, firstTextblockSize);
			tr.setSelection(TextSelection.create(tr.doc, cursorPos));
		}

		view.dispatch(tr);
		view.focus();
	}

	const commands: QuickBarCommands = {
		// --- word count ---
		// Simplest possible: count characters in the document's plain text.
		// Treats each CJK char and each ASCII char as 1; ignores
		// whitespace-vs-word distinctions. Good enough for a status display.
		getWordCount: () => {
			const state = getState();
			if (!state) return 0;
			return state.doc.textContent.length;
		},

		// --- bold ---
		isBoldActive: () => {
			const state = getState();
			return !!state && isMarkActive(state, strongMark());
		},
		isBoldDisabled: () => commands.isHeadingActive(),
		toggleBold: () => {
			if (commands.isBoldDisabled()) return;
			dispatchCommand(toggleMark(strongMark()));
		},

		// --- heading (h1 only) ---
		isHeadingActive: () => {
			const state = getState();
			if (!state) return false;
			return getBlockInfo(state)?.isHeading ?? false;
		},
		toggleHeading: () => {
			const view = getView();
			if (!view) return;
			const info = getBlockInfo(view.state);
			if (!info) return;
			// Replaces any wrapper and the textblock in one step. Align is
			// preserved so "heading + center" can coexist.
			const next = info.isHeading ? buildParagraph(info, { keepAlign: true }) : buildHeading(info);
			replaceCurrentBlock(next);
		},

		// --- center alignment ---
		isCenterActive: () => {
			const state = getState();
			if (!state) return false;
			const info = getBlockInfo(state);
			return info?.textblock.attrs?.align === "center";
		},
		isCenterDisabled: () => {
			const state = getState();
			if (!state) return true;
			const info = getBlockInfo(state);
			if (!info) return true;
			// Only paragraph / heading carry an `align` attribute.
			return info.isInAnyWrapper || !info.textblock.type.spec.attrs?.align;
		},
		toggleCenter: () => {
			if (commands.isCenterDisabled()) return;
			const view = getView();
			if (!view) return;
			const state = view.state;
			const info = getBlockInfo(state);
			if (!info) return;
			const blockStart = state.selection.$from.before(info.textblockDepth);
			const nextAlign = info.textblock.attrs.align === "center" ? null : "center";
			const tr = state.tr.setNodeMarkup(blockStart, undefined, {
				...info.textblock.attrs,
				align: nextAlign,
			});
			view.dispatch(tr);
			view.focus();
		},

		// --- bullet list ---
		isListActive: () => {
			const state = getState();
			if (!state) return false;
			return getBlockInfo(state)?.isInBulletList ?? false;
		},
		toggleList: () => {
			const view = getView();
			if (!view) return;
			const info = getBlockInfo(view.state);
			if (!info) return;
			const next = info.isInBulletList ? buildParagraph(info) : buildBulletList(info);
			replaceCurrentBlock(next);
		},

		// --- blockquote ---
		isBlockquoteActive: () => {
			const state = getState();
			if (!state) return false;
			return getBlockInfo(state)?.isInBlockquote ?? false;
		},
		toggleBlockquote: () => {
			const view = getView();
			if (!view) return;
			const info = getBlockInfo(view.state);
			if (!info) return;
			const next = info.isInBlockquote ? buildParagraph(info) : buildBlockquote(info);
			replaceCurrentBlock(next);
		},

		// --- task list ---
		isTaskListActive: () => {
			const state = getState();
			if (!state) return false;
			return getBlockInfo(state)?.isInTaskList ?? false;
		},
		toggleTaskList: () => {
			const view = getView();
			if (!view) return;
			const info = getBlockInfo(view.state);
			if (!info) return;
			const next = info.isInTaskList ? buildParagraph(info) : buildTaskList(info);
			replaceCurrentBlock(next);
		},
	};

	return commands;
}
