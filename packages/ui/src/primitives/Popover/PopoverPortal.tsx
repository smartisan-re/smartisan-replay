import { type JSX, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { OverlayPortalCore } from "../internal/overlay/OverlayPortalCore.tsx";
import { useOverlayScopeContext } from "../internal/overlay/OverlayScopeContext.tsx";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export interface PopoverPortalProps extends Omit<useRender.ComponentProps<"div">, "render"> {
	/**
	 * The element into which the portal container is mounted.
	 *
	 * @default document.body
	 */
	container?: HTMLElement | ShadowRoot | null;
	/** Whether to keep the portal subtree mounted after the popover finishes closing. */
	keepMounted?: boolean;
}

/**
 * Moves the positioned popup into a portal.
 */
export function PopoverPortal(props: PopoverPortalProps): JSX.Element {
	const context = usePopoverRootContext();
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

export namespace PopoverPortal {
	export type Props = PopoverPortalProps;
}
