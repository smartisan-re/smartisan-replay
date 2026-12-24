import type { Node as ProseMirrorNode } from "prosemirror-model";

export type ProseMirrorDocJSON = ReturnType<ProseMirrorNode["toJSON"]>;

export type InlineImageRenderers = Record<
	string,
	(props: { src: string; alt: string }) => HTMLElement
>;

export interface BuiltinNoteDocument {
	id: string;
	summary: string;
	createdAt: string;
	updatedAt: string;
	inlineImageRenderers?: InlineImageRenderers;
	doc: ProseMirrorDocJSON;
}

export interface BuiltinNoteFolder {
	noteIds: string[];
}
