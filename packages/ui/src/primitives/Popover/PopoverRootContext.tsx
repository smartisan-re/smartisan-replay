import { createContext, type Accessor, useContext } from "solid-js";
import type { OpenTransitionStatus } from "../internal/transition/createOpenTransition.ts";

export interface PopoverRootContextValue {
	open: Accessor<boolean>;
	present: Accessor<boolean>;
	transitionStatus: Accessor<OpenTransitionStatus>;
	restoreFocus: Accessor<boolean>;
	setOpen: (
		open: boolean,
		options: {
			restoreFocus: boolean;
		},
	) => void;
	popupId: string;
	triggerElement: Accessor<HTMLElement | undefined>;
	setTriggerElement: (element: HTMLElement | undefined) => void;
	positionerElement: Accessor<HTMLElement | undefined>;
	setPositionerElement: (element: HTMLElement | undefined) => void;
	portalElement: Accessor<HTMLElement | undefined>;
	setPortalElement: (element: HTMLElement | undefined) => void;
	popupElement: Accessor<HTMLElement | undefined>;
	setPopupElement: (element: HTMLElement | undefined) => void;
	titleId: Accessor<string | undefined>;
	setTitleId: (id: string | undefined) => void;
	descriptionId: Accessor<string | undefined>;
	setDescriptionId: (id: string | undefined) => void;
}

export const PopoverRootContext = createContext<PopoverRootContextValue>();

export function usePopoverRootContext(): PopoverRootContextValue {
	const context = useContext(PopoverRootContext);
	if (!context) {
		throw new Error("Popover parts must be placed inside <Popover.Root>.");
	}
	return context;
}
