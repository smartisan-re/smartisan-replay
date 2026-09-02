import { createContext, useContext } from "solid-js";

export interface PaginationItemRegistration {
	element: HTMLElement;
	value: () => string;
	disabled: () => boolean;
}

interface PaginationListContextValue {
	consumeClickSuppression: () => boolean;
	registerItem: (item: PaginationItemRegistration) => () => void;
	isTabStop: (item: PaginationItemRegistration) => boolean;
}

export const PaginationListContext = createContext<PaginationListContextValue>();

export function usePaginationListContext(): PaginationListContextValue {
	const context = useContext(PaginationListContext);
	if (!context) throw new Error("<Pagination.Item> must be placed inside <Pagination.List>.");
	return context;
}
