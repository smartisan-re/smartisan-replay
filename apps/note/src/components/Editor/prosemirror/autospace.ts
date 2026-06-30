import { type Node } from "prosemirror-model";
import { Plugin, PluginKey } from "prosemirror-state";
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

function decorationsForRange(doc: Node, from: number, to: number): Decoration[] {
	const decos: Decoration[] = [];
	doc.nodesBetween(from, to, (node, pos) => {
		if (!node.isText) return;
		const text = node.text!;
		for (let i = 0; i < text.length - 1; i++) {
			const char = text[i]!;
			const nextChar = text[i + 1]!;
			// If any Mojikumi rule matches (prev matches re1, next matches re2),
			// add autospace to the prev character.
			const matched = MojikumiSet.some(
				([previousClass, nextClass]) => previousClass.test(char) && nextClass.test(nextChar),
			);
			if (matched) {
				decos.push(Decoration.inline(pos + i, pos + i + 1, { class: "text-autospace" }));
			}
		}
	});
	return decos;
}

function buildIncrementalDecoSet(
	oldSet: DecorationSet,
	doc: Node,
	mapping: { mapResult(pos: number): { pos: number } } & { map(pos: number): number },
	steps: Array<{ from: number; to: number }>,
): DecorationSet {
	let newSet = oldSet.map(mapping as any, doc);
	for (const step of steps) {
		const from = Math.max(0, step.from - 2);
		const to = Math.min(doc.content.size, step.to + 2);
		const stale = newSet.find(from, to);
		if (stale.length > 0) newSet = newSet.remove(stale);
		const fresh = decorationsForRange(doc, from, to);
		if (fresh.length > 0) newSet = newSet.add(doc, fresh);
	}
	return newSet;
}

const COMPOSITION_META = "autospace-composition";

export const autospacePlugin = new Plugin<DecorationSet>({
	key: pluginKey,
	state: {
		init(_, { doc }) {
			return DecorationSet.create(doc, decorationsForRange(doc, 0, doc.content.size));
		},
		apply(tr, oldSet) {
			const compositionRange = tr.getMeta(COMPOSITION_META) as
				| { from: number; to: number }
				| undefined;
			if (compositionRange) {
				const stale = oldSet.find(compositionRange.from, compositionRange.to);
				let newSet = stale.length > 0 ? oldSet.remove(stale) : oldSet;
				const fresh = decorationsForRange(tr.doc, compositionRange.from, compositionRange.to);
				return fresh.length > 0 ? newSet.add(tr.doc, fresh) : newSet;
			}
			if (!tr.docChanged) return oldSet;
			const steps: Array<{ from: number; to: number }> = [];
			for (const step of tr.steps) {
				const stepMap = (step as any).getMap?.();
				if (stepMap) {
					stepMap.forEach((oldFrom: number, oldTo: number) => {
						steps.push({ from: tr.mapping.map(oldFrom), to: tr.mapping.map(oldTo) });
					});
				} else {
					steps.push({ from: 0, to: tr.doc.content.size });
				}
			}
			return buildIncrementalDecoSet(oldSet, tr.doc, tr.mapping, steps);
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
					const { $from } = view.state.selection;
					const blockStart = $from.start($from.depth);
					const blockEnd = $from.end($from.depth);
					view.dispatch(
						view.state.tr.setMeta(COMPOSITION_META, {
							from: Math.max(0, blockStart - 1),
							to: Math.min(view.state.doc.content.size, blockEnd + 1),
						}),
					);
				});
				return false;
			},
		},
	},
});
