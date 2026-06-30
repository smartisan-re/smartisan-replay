import { createContext, useContext } from "solid-js";
/**
 * Imperative handle exposed by the editor to surrounding UI (e.g. the
 * Header's "insert image" button). Methods are no-ops until mounted.
 */
export interface EditorHandle {
	insertImage: (src: string) => void;
}
export const EditorContext = createContext<EditorHandle>({
	insertImage: () => {},
});
export function useEditorHandle(): EditorHandle {
	return useContext(EditorContext);
}
