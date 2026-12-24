import { createContext, type Accessor, type JSX, useContext } from "solid-js";

export type PopoverSide = "top" | "right" | "bottom" | "left";
export type PopoverAlign = "start" | "center" | "end";

export interface PopoverPositionerContextValue {
	side: Accessor<PopoverSide>;
	align: Accessor<PopoverAlign>;
	arrowElement: Accessor<HTMLElement | undefined>;
	setArrowElement: (element: HTMLElement | undefined) => void;
	arrowStyle: Accessor<JSX.CSSProperties>;
}

export const PopoverPositionerContext = createContext<PopoverPositionerContextValue>();

export function usePopoverPositionerContext(): PopoverPositionerContextValue {
	const context = useContext(PopoverPositionerContext);
	if (!context) {
		throw new Error("<Popover.Arrow> must be placed inside <Popover.Positioner>.");
	}
	return context;
}
