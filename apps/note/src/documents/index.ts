import { aboutProjectNoteDocument } from "./about-project.ts";

export type { BuiltinNoteDocument, BuiltinNoteFolder, ProseMirrorDocJSON } from "./types.ts";

export const builtinNoteDocuments = [aboutProjectNoteDocument];

export function getBuiltinNoteDocument(noteId: string | undefined) {
	if (!noteId) return undefined;
	return builtinNoteDocuments.find((noteDocument) => noteDocument.id === noteId);
}
