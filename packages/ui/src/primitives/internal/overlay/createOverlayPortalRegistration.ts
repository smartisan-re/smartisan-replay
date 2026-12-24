import { createEffect, onCleanup, type Accessor } from "solid-js";
import type { OverlayScopeContextValue } from "./OverlayScopeContext.tsx";

/** Registers the actual portal subtree as a logical member of its inherited overlay scope. */
export function createOverlayPortalRegistration(
	scope: Accessor<OverlayScopeContextValue | undefined>,
	container: Accessor<HTMLElement | undefined>,
): void {
	createEffect(() => {
		const currentScope = scope();
		const currentContainer = container();
		if (!currentScope || !currentContainer) return;
		onCleanup(currentScope.registerPortalContainer(currentContainer));
	});
}
