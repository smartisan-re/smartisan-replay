import { nodes, schema } from "@sos/app-note/components/Editor/prosemirror/schema.ts";
import { Schema, type NodeType } from "prosemirror-model";
import { addListNodes } from "prosemirror-schema-list";

export const mySchema = new Schema({
	nodes: addListNodes(schema.spec.nodes, "paragraph block*", "block"),
	marks: schema.spec.marks,
});

export function requireNodeType(name: keyof typeof nodes): NodeType {
	const nodeType = mySchema.nodes[name];
	if (!nodeType) throw new Error(`Missing ProseMirror node type: ${name}`);
	return nodeType;
}
