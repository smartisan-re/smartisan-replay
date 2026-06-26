import { demo1NoteDocument } from "./demo-1.ts";
import { demo2NoteDocument } from "./demo-2.ts";

export type { BuiltinNoteDocument, BuiltinNoteFolder, ProseMirrorDocJSON } from "./types.ts";

export const builtinNoteDocuments = [demo1NoteDocument, demo2NoteDocument];

export function getBuiltinNoteDocument(noteId: string | undefined) {
	if (!noteId) return undefined;
	return builtinNoteDocuments.find((noteDocument) => noteDocument.id === noteId);
}
