import { Editor } from "@sos/app-note/components/Editor";
import { EditorContext, type EditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import { Header } from "@sos/app-note/components/Header";
import { type JSX } from "solid-js";
import classes from "./route.module.scss";

interface NotesLayoutProps {
	children?: JSX.Element;
}

export default function NotesLayout(props: NotesLayoutProps) {
	const handle: EditorHandle = { insertImage: () => {} };
	return (
		<EditorContext.Provider value={handle}>
			<div class={classes.root}>
				<Header class={classes.header} />
				<Editor
					onReady={(api) => {
						handle.insertImage = api.insertImage;
					}}
				/>
			</div>
		</EditorContext.Provider>
	);
}
