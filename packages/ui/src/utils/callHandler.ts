import type { JSX } from "solid-js";

export function callHandler<T, E extends Event>(
	event: E & { currentTarget: T; target: Element },
	handler: JSX.EventHandlerUnion<T, E> | undefined,
): boolean {
	if (handler) {
		if (typeof handler === "function") {
			handler(event);
		} else if (Array.isArray(handler)) {
			handler[0](handler[1], event);
		}
	}
	return event.defaultPrevented;
}
