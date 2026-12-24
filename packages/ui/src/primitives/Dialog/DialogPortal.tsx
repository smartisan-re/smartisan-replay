import { type JSX, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { OverlayPortalCore } from "../internal/overlay/OverlayPortalCore.tsx";
import { useOverlayScopeContext } from "../internal/overlay/OverlayScopeContext.tsx";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogPortalProps extends Omit<useRender.ComponentProps<"div">, "render"> {
	/** The mount target. Defaults to the closest overlay scope, then document.body. */
	container?: HTMLElement | ShadowRoot | null;
	/** Whether to keep the portal subtree mounted after the dialog finishes closing. */
	keepMounted?: boolean;
}

/** Moves the dialog into a portal and registers it with the inherited overlay scope. */
export function DialogPortal(props: DialogPortalProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"container",
		"keepMounted",
	]);
	const inheritedScope = useOverlayScopeContext();
	let registeredPortalElement: HTMLElement | undefined;

	return (
		<OverlayPortalCore
			{...others}
			enabled={() => context.present() || !!local.keepMounted}
			class={local.class}
			container={local.container}
			ref={local.ref}
			scope={inheritedScope}
			onElementChange={(element) => {
				if (element) registeredPortalElement = element;
				if (element || context.portalElement() === registeredPortalElement) {
					context.setPortalElement(element);
				}
			}}
		>
			{local.children}
		</OverlayPortalCore>
	);
}

export namespace DialogPortal {
	export type Props = DialogPortalProps;
}
