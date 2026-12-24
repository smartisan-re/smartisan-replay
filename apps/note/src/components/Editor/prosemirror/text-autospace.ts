import type { Node } from "prosemirror-model";

const wide = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}０-９]/u;
const latinOrDigit = /[\p{Script=Latin}0-9]/u;
const punctuation = /[。！？%¢°‰'"℃]/u;
const numericSuffix = /[%¢°‰'"℃]/u;

const mojikumiRules = [
	{ previous: wide, next: latinOrDigit, spacing: 0.25, insertSpaceOnCopy: true },
	{ previous: latinOrDigit, next: wide, spacing: 0.25, insertSpaceOnCopy: true },
	{ previous: punctuation, next: latinOrDigit, spacing: 0.25, insertSpaceOnCopy: false },
	{ previous: latinOrDigit, next: punctuation, spacing: 0.25, insertSpaceOnCopy: false },
];

export interface TextRange {
	from: number;
	to: number;
}

interface AutospaceRange extends TextRange {
	insertSpaceOnCopy: boolean;
}

export function getTextAutospaceRanges(node: Node): AutospaceRange[] {
	const ranges: AutospaceRange[] = [];
	let previous: (TextRange & { char: string }) | undefined;
	node.forEach((child, offset) => {
		if (!child.isText) {
			previous = undefined;
			return;
		}
		let from = offset;
		// Iterate code points, but keep ProseMirror positions in UTF-16 code units.
		for (const char of child.text!) {
			// A quote is a numeric suffix only after a digit, not in words like "don't".
			if (numericSuffix.test(char) && !/[0-9０-９]/u.test(previous?.char ?? "")) {
				previous = undefined;
				from += char.length;
				continue;
			}
			const prev = previous;
			if (prev) {
				const rule = mojikumiRules.find(
					({ previous, next }) => previous.test(prev.char) && next.test(char),
				);
				if (rule) {
					ranges.push({ from: prev.from, to: prev.to, insertSpaceOnCopy: rule.insertSpaceOnCopy });
				}
			}
			previous = { char, from, to: from + char.length };
			from += char.length;
		}
	});
	return ranges;
}
