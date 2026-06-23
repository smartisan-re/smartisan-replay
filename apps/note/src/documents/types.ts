import type { Node as ProseMirrorNode } from "prosemirror-model";

export type ProseMirrorDocJSON = ReturnType<ProseMirrorNode["toJSON"]>;

export interface BuiltinNoteDocument {
	id: string;
	summary: string;
	createdAt: string;
	updatedAt: string;
	doc: ProseMirrorDocJSON;
}

export interface BuiltinNoteFolder {
	noteIds: string[];
}
