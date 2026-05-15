import { Editor } from "@sos/app-note/components/Editor";
import { EditorContext, type EditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import { Header } from "@sos/app-note/components/Header";

export default function App() {
	// Mutable handle: Editor fills `insertImage` on mount; Header reads it on click.
	const handle: EditorHandle = { insertImage: () => {} };
	return (
		<EditorContext.Provider value={handle}>
			<Header />
			<Editor
				onReady={(api) => {
					handle.insertImage = api.insertImage;
				}}
			/>
		</EditorContext.Provider>
	);
}
