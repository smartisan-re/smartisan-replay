import { useAction, useSubmission } from "@solidjs/router";
import { Editor } from "@sos/app-note/components/Editor";
import { EditorContext, type EditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import { Header } from "@sos/app-note/components/Header";
import { getBuiltinNoteDocument } from "@sos/app-note/documents";
import { useParams } from "@sos/app-note/router.api.ts";
import { defineRoute } from "@sos/router";
import { createSignal } from "solid-js";
import { ExportSharePicture } from "./_components/SharePicturePreview/services.ts";
import classes from "./route.module.scss";

export const route = defineRoute("/notes/:noteId?");

declare module "@sos/app-note/router.api.ts" {
	interface NoteRouteRegistry {
		notes: typeof route;
	}
}

export default function NotesLayout() {
	const params = useParams("/notes/:noteId?");
	const [editor, setEditor] = createSignal<EditorHandle>();
	const exportPicture = useAction(ExportSharePicture.Mutation);
	const submission = useSubmission(ExportSharePicture.Mutation);

	return (
		<EditorContext.Provider value={editor}>
			<div class={classes.root}>
				<Header
					class={classes.header}
					shareButtonProps={{
						disabled: !editor() || submission.pending,
						onClick: () => {
							exportPicture(editor()!.getDocument()).catch((error) => console.error(error));
						},
					}}
				/>
				<Editor initialDoc={getBuiltinNoteDocument(params.noteId)?.doc} onReady={setEditor} />
			</div>
		</EditorContext.Provider>
	);
}
