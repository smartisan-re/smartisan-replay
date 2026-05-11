import type { Node as PMNode, NodeType } from "prosemirror-model";
import { Plugin } from "prosemirror-state";
import { canJoin } from "prosemirror-transform";

/** Node type names that should be merged with adjacent same-type siblings. */
const JOINABLE_TYPE_NAMES = new Set(["bullet_list", "ordered_list", "task_list"]);

function isJoinableType(type: NodeType): boolean {
	return JOINABLE_TYPE_NAMES.has(type.name);
}

/**
 * Walk the document and return every position at which two adjacent same-type
 * joinable nodes meet (i.e. the `.before` position of the right-hand sibling).
 */
function findJoinPositions(doc: PMNode): number[] {
	const positions: number[] = [];

	function visit(node: PMNode, basePos: number) {
		let offset = basePos;
		for (let i = 0; i < node.childCount; i++) {
			const child = node.child(i);
			if (i > 0) {
				const prev = node.child(i - 1);
				if (prev.type === child.type && isJoinableType(child.type)) {
					positions.push(offset);
				}
			}
			if (!child.isLeaf) {
				visit(child, offset + 1);
			}
			offset += child.nodeSize;
		}
	}

	// `doc` itself is not visited by `descendants`; start by walking its
	// children at document-position 0.
	visit(doc, 0);
	return positions;
}

/**
 * After every transaction that changes the document, scan for adjacent
 * same-type list nodes (`bullet_list`, `ordered_list`, `task_list`) and join
 * them into one. This implements the "auto-merge adjacent lists" UX:
 *
 *  - Toggling a paragraph between two same-type lists into a list item merges
 *    all three into a single list.
 *  - Deleting a non-list block sandwiched between two same-type lists merges
 *    them.
 */
export function autoMergeListsPlugin(): Plugin {
	return new Plugin({
		appendTransaction(transactions, _oldState, newState) {
			if (!transactions.some((tr) => tr.docChanged)) return null;

			const tr = newState.tr;
			let safety = 32;
			while (safety-- > 0) {
				const positions = findJoinPositions(tr.doc);
				if (positions.length === 0) break;

				// Join in reverse order so earlier (smaller) positions remain
				// valid as later joins are applied.
				let didJoin = false;
				for (let i = positions.length - 1; i >= 0; i--) {
					const pos = positions[i];
					if (pos === undefined) continue;
					if (canJoin(tr.doc, pos)) {
						tr.join(pos);
						didJoin = true;
					}
				}
				if (!didJoin) break;
			}

			return tr.steps.length > 0 ? tr : null;
		},
	});
}
