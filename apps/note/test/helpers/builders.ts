import { mySchema } from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import { Fragment, type Node as PMNode, type NodeType } from "prosemirror-model";

/**
 * Thin builders bound to `mySchema` so tests can construct documents without
 * fighting the schema API. Each helper accepts either node children directly
 * or `(attrs, ...children)` when the node type has attributes worth setting.
 */

type Child = PMNode | string;

function asContent(children: Child[]): PMNode[] {
	return children
		.filter((c) => !(typeof c === "string" && c.length === 0))
		.map((c) => (typeof c === "string" ? mySchema.text(c) : c));
}

function node(typeName: string, attrs: Record<string, unknown> | null, children: Child[]): PMNode {
	const type = mySchema.nodes[typeName] as NodeType | undefined;
	if (!type) throw new Error(`Unknown node type: ${typeName}`);
	return type.create(attrs, Fragment.fromArray(asContent(children)));
}

export const text = (s: string): PMNode => mySchema.text(s);

export function doc(...children: Child[]): PMNode {
	return node("doc", null, children);
}

/** `p("foo")` or `p({ align: "center" }, "foo")` */
export function p(attrsOrFirst: Record<string, unknown> | Child, ...rest: Child[]): PMNode {
	if (isAttrs(attrsOrFirst)) return node("paragraph", attrsOrFirst, rest);
	return node("paragraph", null, [attrsOrFirst as Child, ...rest]);
}

/** `h(1, "title")` or `h(1, { align: "center" }, "title")` */
export function h(
	level: number,
	attrsOrFirst: Record<string, unknown> | Child,
	...rest: Child[]
): PMNode {
	if (isAttrs(attrsOrFirst)) {
		return node("heading", { level, ...attrsOrFirst }, rest);
	}
	return node("heading", { level }, [attrsOrFirst as Child, ...rest]);
}

export const h1 = (...args: [Child, ...Child[]] | [Record<string, unknown>, ...Child[]]): PMNode =>
	h(1, ...(args as [Record<string, unknown> | Child, ...Child[]]));

export const ul = (...items: PMNode[]): PMNode => node("bullet_list", null, items);
export const li = (...children: Child[]): PMNode => node("list_item", null, children);

export const tlist = (...items: PMNode[]): PMNode => node("task_list", null, items);

/** `titem("foo")` or `titem({ checked: true }, "foo")` */
export function titem(attrsOrFirst: Record<string, unknown> | Child, ...rest: Child[]): PMNode {
	if (isAttrs(attrsOrFirst)) return node("task_list_item", attrsOrFirst, rest);
	return node("task_list_item", { checked: false }, [attrsOrFirst as Child, ...rest]);
}

export const bq = (...children: Child[]): PMNode => node("blockquote", null, children);

export const strong = (s: string): PMNode => {
	const mark = mySchema.marks.strong!.create();
	return mySchema.text(s, [mark]);
};

function isAttrs(v: unknown): v is Record<string, unknown> {
	return v !== null && typeof v === "object" && !(v as { type?: unknown }).type;
}
