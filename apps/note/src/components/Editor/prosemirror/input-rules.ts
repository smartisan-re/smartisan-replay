import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import {
	InputRule,
	ellipsis,
	emDash,
	inputRules,
	smartQuotes,
	textblockTypeInputRule,
	wrappingInputRule,
} from "prosemirror-inputrules";
import type { NodeType } from "prosemirror-model";
import { type EditorState, type Plugin, TextSelection, type Transaction } from "prosemirror-state";

/** Function-shaped handler accepted by `InputRule` (the string form is rejected). */
type RuleHandler = (
	state: EditorState,
	match: RegExpMatchArray,
	start: number,
	end: number,
) => Transaction | null;

/**
 * `InputRule.match` / `.handler` are typed as `@internal`, so reach into them
 * through this narrow shape rather than `any`.
 */
type InputRuleInternals = { match: RegExp; handler: RuleHandler | string };

/**
 * Node types whose presence above the cursor disables further "enter another
 * block format" input rules. This mirrors the QuickBar's mutual-exclusivity
 * model so that markdown shortcuts can't be used to bypass it.
 */
function isCursorInBlockFormatScope(state: EditorState): boolean {
	const wrapperNames = new Set([
		"heading",
		"bullet_list",
		"ordered_list",
		"blockquote",
		"task_list",
		// task_list_item is a textblock and is always inside a task_list, but
		// we list it explicitly for clarity / robustness.
		"task_list_item",
	]);
	const { $from } = state.selection;
	for (let d = $from.depth; d >= 0; d--) {
		if (wrapperNames.has($from.node(d).type.name)) return true;
	}
	return false;
}

/**
 * Wrap an InputRule so its handler is skipped (returns null) whenever the
 * cursor is already inside another block-format scope. This is an explicit
 * top-level guard; some rules (e.g. `bulletListRule` inside a list_item)
 * would already no-op via schema constraints, but blockquote-allowed-children
 * is permissive enough that nesting could otherwise happen, so we enforce
 * the policy in one place.
 */
function guardBlockFormatRule(rule: InputRule): InputRule {
	const internals = rule as unknown as InputRuleInternals;
	const { match, handler } = internals;
	if (typeof handler !== "function") {
		// Our block-format rules all use function handlers; a string handler
		// would mean someone added a rule via the shorthand form. Pass it
		// through unchanged rather than silently rewriting it.
		return rule;
	}
	return new InputRule(match, (state, m, start, end) => {
		if (isCursorInBlockFormatScope(state)) return null;
		return handler(state, m, start, end);
	});
}

/* ---------- Block-format rules (adapted from prosemirror-example-setup) ---- */

function blockquoteRule(nodeType: NodeType): InputRule {
	return wrappingInputRule(/^\s*>\s$/, nodeType);
}

function bulletListRule(nodeType: NodeType): InputRule {
	return wrappingInputRule(/^\s*([-+*])\s$/, nodeType);
}

function orderedListRule(nodeType: NodeType): InputRule {
	return wrappingInputRule(
		/^(\d+)\.\s$/,
		nodeType,
		(match) => ({ order: Number(match[1]) }),
		(match, node) => node.childCount + node.attrs.order === Number(match[1]),
	);
}

/**
 * Heading rule limited to H1. The UI only exposes a single heading level,
 * so we deliberately do not register `## ` … `###### `.
 */
function headingOneRule(nodeType: NodeType): InputRule {
	return textblockTypeInputRule(/^#\s$/, nodeType, () => ({ level: 1 }));
}

/* ---------- Task-list rules ---------- */

/**
 * Custom rule for "- [ ] " / "- [x] ". Replaces the current textblock with
 * a `task_list > task_list_item` carrying the textblock's remaining inline
 * content. The replacement is only attempted when the parent allows a
 * task_list at this position (schema check); the outer guard additionally
 * blocks the rule when the cursor is inside another block-format scope.
 */
function taskListRule(checked: boolean, pattern: RegExp): InputRule {
	return new InputRule(pattern, (state, _match, start, end) => {
		const taskList = mySchema.nodes.task_list;
		const taskItem = mySchema.nodes.task_list_item;
		if (!taskList || !taskItem) return null;

		const { $from } = state.selection;
		const parent = $from.node(-1);
		const index = $from.index(-1);
		// Replace the textblock occupying [start-1, end] with a task_list.
		// The textblock's parent must accept a task_list at this index.
		if (!parent.canReplaceWith(index, index + 1, taskList)) return null;

		const textblock = $from.parent;
		// Inline content after the matched markdown trigger (typically empty
		// — the rule fires the moment the user types the trailing space, so
		// `end` is at the end of "[ ] " / "[x] ").
		const remainingInline = textblock.content.cut(end - $from.start());
		const item = taskItem.create({ checked }, remainingInline);
		const list = taskList.create(null, item);

		const blockStart = $from.before();
		const blockEnd = $from.after();
		const tr = state.tr.replaceWith(blockStart, blockEnd, list);
		// Without this, `replaceWith` maps the original cursor to the end of
		// the replaced range — which is *after* the new task_list, kicking
		// the caret onto the following block. Put the caret at the start of
		// the new task_list_item's inline content instead. Position layout:
		//   blockStart            → task_list "before"
		//   blockStart + 1        → task_list_item "before"
		//   blockStart + 2        → start of task_list_item content
		tr.setSelection(TextSelection.create(tr.doc, blockStart + 2));
		return tr;
	});
}

/* ---------- Aggregate plugin ---------- */

/**
 * Assemble all input rules used by the editor. Block-format rules are
 * wrapped with `guardBlockFormatRule` so they no-op when the cursor is
 * already inside heading / bullet_list / ordered_list / blockquote /
 * task_list. Typography rules (smart quotes / ellipsis / em-dash) pass
 * through unguarded.
 */
export function createInputRulesPlugin(): Plugin {
	const blockRules: InputRule[] = [];
	const { nodes } = mySchema;

	if (nodes.blockquote) blockRules.push(blockquoteRule(nodes.blockquote));
	if (nodes.ordered_list) blockRules.push(orderedListRule(nodes.ordered_list));
	if (nodes.bullet_list) blockRules.push(bulletListRule(nodes.bullet_list));
	if (nodes.heading) blockRules.push(headingOneRule(nodes.heading));
	blockRules.push(taskListRule(false, /^\s*-?\s*\[\s?]\s$/));
	blockRules.push(taskListRule(true, /^\s*-?\s*\[[xX]]\s$/));

	return inputRules({
		rules: [...smartQuotes, ellipsis, emDash, ...blockRules.map(guardBlockFormatRule)],
	});
}
