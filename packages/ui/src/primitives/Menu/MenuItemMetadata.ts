import type { Accessor } from "solid-js";

const menuItemLabels = new WeakMap<HTMLElement, Accessor<string | undefined>>();

export function registerMenuItemLabel(
	element: HTMLElement,
	label: Accessor<string | undefined>,
): () => void {
	menuItemLabels.set(element, label);
	return () => {
		if (menuItemLabels.get(element) === label) menuItemLabels.delete(element);
	};
}

export function getMenuItemLabel(element: HTMLElement): string {
	return (
		menuItemLabels.get(element)?.() ??
		element.getAttribute("aria-label") ??
		element.textContent ??
		""
	).trim();
}
