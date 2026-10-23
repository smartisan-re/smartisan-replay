import { type Node } from "prosemirror-model";
import { Plugin, PluginKey, type Transaction } from "prosemirror-state";
import { AddMarkStep, RemoveMarkStep } from "prosemirror-transform";
import { Decoration, DecorationSet } from "prosemirror-view";

const pluginKey = new PluginKey<DecorationSet>("autospace");

const charClass句尾标点 = "。！？";
const charClass数字后 = "%¢°‰'\"℃";
const charClass平假名 = "\\p{Script=Hiragana}";
const charClass片假名 = "\\p{Script=Katakana}";
const charClass汉字 = "\\p{Script=Han}";
const charClass半角数字 = "\\p{Nd}";
const charClass罗马字 = "\\p{Script=Latin}";
const charClass全角数字 = "\\uFF10-\\uFF19";

// 标点挤压集
const MojikumiSet: Array<[RegExp, RegExp, number]> = [
	// [句尾标点, 数字后, 平假名, 片假名, 汉字] -> [半角数字, 罗马字]
	[
		new RegExp(
			`[${[
				charClass句尾标点,
				charClass数字后,
				charClass平假名,
				charClass片假名,
				charClass汉字,
			].join("")}]`,
			"u",
		),
		new RegExp(`[${[charClass半角数字, charClass罗马字].join("")}]`, "u"),
		0.25,
	],
	// [半角数字, 罗马字] -> [句尾标点, 数字后, 平假名, 片假名, 汉字, 全角数字]
	[
		new RegExp(`[${[charClass半角数字, charClass罗马字].join("")}]`, "u"),
		new RegExp(
			`[${[
				charClass句尾标点,
				charClass数字后,
				charClass平假名,
				charClass片假名,
				charClass汉字,
				charClass全角数字,
			].join("")}]`,
			"u",
		),
		0.25,
	],
];

interface Range {
	from: number;
	to: number;
}

function decorationsForTextblock(node: Node, pos: number): Decoration[] {
	const decos: Decoration[] = [];
	let previous: (Range & { char: string }) | undefined;
	node.forEach((child, offset) => {
		if (!child.isText) {
			previous = undefined;
			return;
		}
		let from = pos + 1 + offset;
		// Iterate code points, but keep ProseMirror positions in UTF-16 code units.
		for (const char of child.text!) {
			const prev = previous;
			if (
				prev &&
				MojikumiSet.some(
					([previousClass, nextClass]) => previousClass.test(prev.char) && nextClass.test(char),
				)
			) {
				decos.push(Decoration.inline(prev.from, prev.to, { class: "text-autospace" }));
			}
			previous = { char, from, to: from + char.length };
			from += char.length;
		}
	});
	return decos;
}

function refreshTextblocks(set: DecorationSet, doc: Node, ranges: Range[]): DecorationSet {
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
		set = set.add(doc, decorationsForTextblock(node, pos));
	}
	return set;
}

function changedRanges(tr: Transaction): Range[] {
	const ranges: Range[] = [];
	tr.steps.forEach((step, index) => {
		const remaining = tr.mapping.slice(index + 1);
		const addRange = (from: number, to: number) => {
			ranges.push({ from: remaining.map(from, -1), to: remaining.map(to, 1) });
		};
		step.getMap().forEach((_oldFrom, _oldTo, newFrom, newTo) => {
			addRange(newFrom, newTo);
		});
		// Mark steps split/merge text nodes without reporting position changes.
		if (step instanceof AddMarkStep || step instanceof RemoveMarkStep) {
			addRange(step.from, step.to);
		}
	});
	return ranges;
}

const COMPOSITION_META = "autospace-composition";

export const autospacePlugin = new Plugin<DecorationSet>({
	key: pluginKey,
	state: {
		init(_, { doc }) {
			return refreshTextblocks(DecorationSet.empty, doc, [{ from: 0, to: doc.content.size }]);
		},
		apply(tr, oldSet) {
			const compositionRange = tr.getMeta(COMPOSITION_META) as Range | undefined;
			if (!tr.docChanged && !compositionRange) return oldSet;
			const ranges = changedRanges(tr);
			if (compositionRange) ranges.push(compositionRange);
			return refreshTextblocks(oldSet.map(tr.mapping, tr.doc), tr.doc, ranges);
		},
	},
	props: {
		decorations(state) {
			return pluginKey.getState(state);
		},
		handleDOMEvents: {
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
