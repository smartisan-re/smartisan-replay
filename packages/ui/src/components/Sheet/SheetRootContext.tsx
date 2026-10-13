import { createContext, useContext } from "solid-js";

export const SheetRootContext = createContext<"drawer" | "dialog">();

export function useSheetRootContext() {
	const context = useContext(SheetRootContext);
	if (!context) throw new Error("Sheet parts must be placed inside <Sheet.Root>.");
	return context;
}
