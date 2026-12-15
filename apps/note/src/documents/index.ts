import { aboutProjectNoteDocument } from "./about-project.tsx";
import type { BuiltinNoteDocument } from "./types.ts";

export type {
	BuiltinNoteDocument,
	BuiltinNoteFolder,
	InlineImageRenderers,
	ProseMirrorDocJSON,
} from "./types.ts";

export const builtinNoteDocuments: BuiltinNoteDocument[] = [aboutProjectNoteDocument];

export function getBuiltinNoteDocument(noteId: string | undefined) {
	if (!noteId) return undefined;
	return builtinNoteDocuments.find((noteDocument) => noteDocument.id === noteId);
}
