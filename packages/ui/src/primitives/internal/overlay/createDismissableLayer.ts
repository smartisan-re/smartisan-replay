import { createEffect, onCleanup, type Accessor } from "solid-js";
import type { OverlayScopeContextValue } from "./OverlayScopeContext.tsx";
import {
	registerOverlayLayer,
	type OutsidePressBehavior,
	type OverlayDismissReason,
} from "./OverlayStack.ts";

export interface CreateDismissableLayerOptions {
	enabled: Accessor<boolean>;
	ownerDocument: Accessor<Document | undefined>;
	contains: (event: Event) => boolean;
	onDismiss: (reason: OverlayDismissReason, event: Event) => void;
	outsidePress?: {
		behavior: Accessor<OutsidePressBehavior>;
		isEligible?: (event: PointerEvent) => boolean;
		shouldDismiss?: (event: MouseEvent | PointerEvent) => boolean;
	};
	scope?: Accessor<OverlayScopeContextValue | undefined>;
}

/**
 * Registers a dismissable overlay while it is enabled.
 */
export function createDismissableLayer(options: CreateDismissableLayerOptions): void {
	createEffect(() => {
		if (!options.enabled()) return;
		const ownerDocument = options.ownerDocument();
		if (!ownerDocument) return;

		const unregister = registerOverlayLayer(ownerDocument, {
			contains: options.contains,
			onDismiss: options.onDismiss,
			outsidePress: options.outsidePress,
			scope: options.scope?.(),
		});
		onCleanup(unregister);
	});
}
