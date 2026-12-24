import { mergeRefs } from "@solid-primitives/refs";
import { onCleanup, type Ref } from "solid-js";
import type { WindowRootContextValue } from "./WindowRootContext.tsx";

/** Registers a rendered window control that must not change window activation. */
export function createWindowActivationExclusion<T extends HTMLElement>(
	context: WindowRootContextValue,
	forwardedRef: Ref<T> | undefined,
): Ref<T> {
	let element: T | undefined;
	onCleanup(() => {
		if (element) context.activationExclusions.delete(element);
	});

	return mergeRefs((next: T) => {
		if (element) context.activationExclusions.delete(element);
		element = next;
		context.activationExclusions.add(next);
	}, forwardedRef);
}
