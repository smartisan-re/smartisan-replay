import type { Node } from "prosemirror-model";
import { type Accessor, createContext, useContext } from "solid-js";

export interface EditorHandle {
	getDocument: () => Node;
	insertImage: (src: string) => void;
}

export const EditorContext = createContext<Accessor<EditorHandle | undefined>>(() => undefined);

export function useEditorHandle() {
	return useContext(EditorContext);
}
