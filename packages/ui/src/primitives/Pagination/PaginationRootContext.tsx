import { createContext, type Accessor, useContext } from "solid-js";

export interface PaginationRootContextValue {
	value: Accessor<string | undefined>;
	disabled: Accessor<boolean>;
	setValue: (value: string) => void;
}

export const PaginationRootContext = createContext<PaginationRootContextValue>();

export function usePaginationRootContext(): PaginationRootContextValue {
	const context = useContext(PaginationRootContext);
	if (!context) throw new Error("Pagination parts must be placed inside <Pagination.Root>.");
	return context;
}
