import { Editor } from "@sos/app-note/components/Editor";
import { EditorContext, type EditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import { Header } from "@sos/app-note/components/Header";
import classes from "./index.module.scss";

export default function App() {
	// Mutable handle: Editor fills `insertImage` on mount; Header reads it on click.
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
