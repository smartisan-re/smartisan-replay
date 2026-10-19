import { onCleanup, type Accessor } from "solid-js";
import { getNavigableMenuItems } from "./MenuRoot.tsx";
import type { MenuRootContextValue } from "./MenuRootContext.tsx";

/** Shared item navigation, following Base UI 1.7's useListNavigation. */
export function createMenuItemInteraction(
	context: MenuRootContextValue,
	element: Accessor<HTMLElement | undefined>,
) {
	const highlighted = () => context.activeItem() === element();

	const clear = () => {
		if (highlighted()) context.setActiveItem(null);
	};
	onCleanup(clear);

	return {
		highlighted,
		focus(event: FocusEvent & { currentTarget: HTMLElement }) {
			if (context.open()) context.setActiveItem(event.currentTarget);
		},
		blur: clear,
		pointerMove(event: PointerEvent & { currentTarget: HTMLElement }) {
			if (!context.open() || event.pointerType === "touch") return false;
			context.setPointerNavigation(true);
			context.setActiveItem(event.currentTarget);
			event.currentTarget.focus({ preventScroll: true });
			return true;
		},
		pointerLeave(event: PointerEvent) {
			if (!context.open() || !context.pointerNavigation() || event.pointerType === "touch") {
				return;
			}
			const popup = context.popupElement();
			const relatedTarget = event.relatedTarget;
			if (
				relatedTarget instanceof Node &&
				getNavigableMenuItems(popup).some((item) => item.contains(relatedTarget))
			) {
				return;
			}
			clear();
			// Only return focus from this popup, never from a portalled child overlay.
			if (popup?.contains(popup.ownerDocument.activeElement)) {
				popup.focus({ preventScroll: true });
			}
		},
	};
}
