import { createContext, type Accessor, useContext } from "solid-js";
import type { OpenTransitionStatus } from "../internal/transition/createOpenTransition.ts";

export interface DialogRootContextValue {
	open: Accessor<boolean>;
	present: Accessor<boolean>;
	transitionStatus: Accessor<OpenTransitionStatus>;
	restoreFocus: Accessor<boolean>;
	role: "alertdialog" | "dialog";
	setOpen: (open: boolean, options: { restoreFocus: boolean }) => void;
	popupId: string;
	triggerElement: Accessor<HTMLElement | undefined>;
	setTriggerElement: (element: HTMLElement | undefined) => void;
	portalElement: Accessor<HTMLElement | undefined>;
	setPortalElement: (element: HTMLElement | undefined) => void;
	backdropElement: Accessor<HTMLElement | undefined>;
	setBackdropElement: (element: HTMLElement | undefined) => void;
	popupElement: Accessor<HTMLElement | undefined>;
	setPopupElement: (element: HTMLElement | undefined) => void;
	titleId: Accessor<string | undefined>;
	setTitleId: (id: string | undefined) => void;
	descriptionId: Accessor<string | undefined>;
	setDescriptionId: (id: string | undefined) => void;
}

export const DialogRootContext = createContext<DialogRootContextValue>();

export function useDialogRootContext(): DialogRootContextValue {
	const context = useContext(DialogRootContext);
	if (!context) throw new Error("Dialog parts must be placed inside <Dialog.Root>.");
	return context;
}
