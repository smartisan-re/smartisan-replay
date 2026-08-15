/** Returns whether an event originated from an element, including through Shadow DOM. */
export function eventOccurredInside(event: Event, element: HTMLElement | undefined): boolean {
	if (!element) return false;
	if (event.composedPath().includes(element)) return true;
	return event.target instanceof Node && element.contains(event.target);
}
