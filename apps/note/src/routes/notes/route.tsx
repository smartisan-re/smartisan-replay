import { useParams } from "@solidjs/router";
import { Editor } from "@sos/app-note/components/Editor";
import { EditorContext, type EditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import { Header } from "@sos/app-note/components/Header";
import { getBuiltinNoteDocument } from "@sos/app-note/documents";
import classes from "./route.module.scss";

export default function NotesLayout() {
	const params = useParams<{ noteId?: string }>();
	const handle: EditorHandle = { insertImage: () => {} };

	return (
		<EditorContext.Provider value={handle}>
			<div class={classes.root}>
				<Header class={classes.header} />
				<Editor
					initialDoc={getBuiltinNoteDocument(params.noteId)?.doc}
					onReady={(api) => {
						handle.insertImage = api.insertImage;
					}}
				/>
			</div>
		</EditorContext.Provider>
	);
}
