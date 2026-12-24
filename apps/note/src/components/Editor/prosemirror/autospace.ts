import { Fragment, type Node, Slice } from "prosemirror-model";
import { Plugin, PluginKey, type Transaction } from "prosemirror-state";
import { Decoration, DecorationSet, type EditorView } from "prosemirror-view";
import classes from "../prosemirror.module.scss";
import { getTextAutospaceRanges, type TextRange } from "./text-autospace.ts";

const pluginKey = new PluginKey<DecorationSet>("autospace");

function refreshTextblocks(set: DecorationSet, doc: Node, ranges: TextRange[]): DecorationSet {
	const blocks = new Map<number, Node>();
	for (const range of ranges) {
		// Include both sides of insertions, deletions and block boundaries.
		const from = Math.max(0, Math.min(range.from, range.to) - 1);
		const to = Math.min(doc.content.size, Math.max(range.from, range.to) + 1);
		doc.nodesBetween(from, to, (node, pos) => {
			if (!node.isTextblock) return;
			blocks.set(pos, node);
			return false;
		});
	}
	for (const [pos, node] of blocks) {
		set = set.remove(set.find(pos, pos + node.nodeSize));
		const decorations = getTextAutospaceRanges(node).map(({ from, to, insertSpaceOnCopy }) =>
			Decoration.inline(
				pos + 1 + from,
				pos + 1 + to,
				{ class: classes.textAutospace! },
				{ insertSpaceOnCopy },
			),
		);
		set = set.add(doc, decorations);
	}
	return set;
}

function changedRanges(tr: Transaction): TextRange[] {
	const ranges: TextRange[] = [];
	tr.mapping.maps.forEach((map, index) => {
		const remaining = tr.mapping.slice(index + 1);
		map.forEach((_oldFrom, _oldTo, from, to) => {
			ranges.push({ from: remaining.map(from, -1), to: remaining.map(to, 1) });
		});
	});
	return ranges;
}

function addSpaces(fragment: Fragment, start: number, spaces: Set<number>): Fragment {
	const children: Node[] = [];
	fragment.forEach((node, offset, index) => {
		const pos = start + offset;
		if (!node.isText) {
			children.push(node.isLeaf ? node : node.copy(addSpaces(node.content, pos + 1, spaces)));
			return;
		}

		const { schema } = node.type;
		if (spaces.has(pos)) {
			// A space at a formatting boundary belongs only to marks shared by both sides.
			const marks = fragment.child(index - 1).marks.filter((mark) => mark.isInSet(node.marks));
			children.push(schema.text(" ", marks));
		}

		const text = node.text!;
		let result = "";
		let last = 0;
		for (let i = 1; i < text.length; i++) {
			if (!spaces.has(pos + i)) continue;
			result += text.slice(last, i) + " ";
			last = i;
		}
		children.push(last === 0 ? node : schema.text(result + text.slice(last), node.marks));
	});
	return Fragment.fromArray(children);
}

// transformCopied also runs during drag-and-drop. Only copy and cut should add spaces.
function copyWithAutospaces(view: EditorView, event: ClipboardEvent) {
	const { state } = view;
	const { from, to } = state.selection;
	const clipboard = event.clipboardData;
	if (!clipboard || state.selection.empty) return false;

	const spaces = new Set<number>();
	for (const decoration of pluginKey
		.getState(state)!
		.find(from, to, (spec) => spec.insertSpaceOnCopy)) {
		if (from < decoration.to && decoration.to < to) spaces.add(decoration.to);
	}
	if (!spaces.size) return false;

	const slice = state.selection.content();
	// The slice includes the opening tokens of the ancestors at the selection start.
	const content = addSpaces(slice.content, from - slice.openStart, spaces);
	const { dom, text } = view.serializeForClipboard(
		new Slice(content, slice.openStart, slice.openEnd),
	);
	event.preventDefault();
	clipboard.clearData();
	clipboard.setData("text/html", dom.innerHTML);
	clipboard.setData("text/plain", text);
	if (event.type === "cut") {
		view.dispatch(state.tr.deleteSelection().scrollIntoView().setMeta("uiEvent", "cut"));
	}
	return true;
}

const COMPOSITION_META = "autospace-composition";

export const autospacePlugin = new Plugin<DecorationSet>({
	key: pluginKey,
	state: {
		init(_, { doc }) {
			return refreshTextblocks(DecorationSet.empty, doc, [{ from: 0, to: doc.content.size }]);
		},
		apply(tr, oldSet) {
			const compositionRange = tr.getMeta(COMPOSITION_META) as TextRange | undefined;
			const ranges = changedRanges(tr);
			if (compositionRange) ranges.push(compositionRange);
			if (!ranges.length) return oldSet;
			return refreshTextblocks(oldSet.map(tr.mapping, tr.doc), tr.doc, ranges);
		},
	},
	props: {
		decorations(state) {
			return pluginKey.getState(state);
		},
		handleDOMEvents: {
			copy: copyWithAutospaces,
			cut: copyWithAutospaces,
			// After IME commits, rescan the paragraph so decorations update immediately.
			compositionend(view) {
				requestAnimationFrame(() => {
					if (view.isDestroyed) return;
					const { from, to } = view.state.selection;
					view.dispatch(view.state.tr.setMeta(COMPOSITION_META, { from, to }));
				});
				return false;
			},
		},
	},
});
