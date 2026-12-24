import { type JSX } from "solid-js";
import { DialogRootImpl, type DialogRootProps } from "../Dialog/DialogRoot.tsx";

export interface AlertDialogRootProps extends DialogRootProps {}

/** Groups all parts of a modal alert dialog without rendering an element. */
export function AlertDialogRoot(props: AlertDialogRootProps): JSX.Element {
	return <DialogRootImpl {...props} disablePointerDismissal role="alertdialog" />;
}

export namespace AlertDialogRoot {
	export type Props = AlertDialogRootProps;
}
