import { mergeRefs } from "@solid-primitives/refs";
import { createEffect, createSignal, type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { createFocusScope } from "../internal/focus/createFocusScope.ts";
import {
	getOverlayPortalDescendants,
	useOverlayPortalNode,
	useOverlayPortalScope,
} from "../internal/overlay/OverlayPortalContext.tsx";
import { getOpenTransitionStateProps } from "../internal/transition/getOpenTransitionStateProps.ts";
import { getMenuItemLabel } from "./MenuItemMetadata.ts";
import { useMenuPositionerContext } from "./MenuPositionerContext.tsx";
import { getNavigableMenuItems } from "./MenuRoot.tsx";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export interface MenuPopupProps extends useRender.ComponentProps<"div"> {}

function focusRelativeItem(
	items: HTMLElement[],
	activeElement: Element | null,
	delta: -1 | 1,
	loop: boolean,
): void {
	if (items.length === 0) return;
	const currentIndex = items.indexOf(activeElement as HTMLElement);
	let nextIndex = currentIndex + delta;
	if (currentIndex === -1) nextIndex = delta === 1 ? 0 : items.length - 1;
	if (loop) nextIndex = (nextIndex + items.length) % items.length;
	if (nextIndex < 0 || nextIndex >= items.length) return;
	items[nextIndex]?.focus({ preventScroll: true });
}

function normalizedLabel(label: string): string {
	return label.normalize("NFKC").toLocaleLowerCase();
}

function isMenuItem(target: HTMLElement): boolean {
	return ["menuitem", "menuitemcheckbox", "menuitemradio"].includes(
		target.getAttribute("role") ?? "",
	);
}

function focusTypeaheadMatch(
	items: HTMLElement[],
	activeElement: Element | null,
	query: string,
	repeatedCharacter: boolean,
): void {
	if (items.length === 0) return;
	const currentIndex = items.indexOf(activeElement as HTMLElement);
	const startOffset = repeatedCharacter || query.length === 1 ? 1 : 0;

	for (let offset = startOffset; offset < items.length + startOffset; offset += 1) {
		const index = (Math.max(currentIndex, 0) + offset) % items.length;
		const item = items[index];
		if (item && normalizedLabel(getMenuItemLabel(item)).startsWith(query)) {
			item.focus({ preventScroll: true });
			return;
		}
	}
}

/** The accessible container for menu items. */
export function MenuPopup(props: MenuPopupProps): JSX.Element {
	const context = useMenuRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"id",
		"role",
		"tabIndex",
		"aria-labelledby",
		"aria-orientation",
		"onKeyDown",
		"onPointerEnter",
		"onPointerMove",
		"onPointerLeave",
		"hidden",
		"data-open",
		"data-closed",
		"data-starting-style",
		"data-ending-style",
		"data-side",
		"data-align",
	]);
	const [popupElement, setPopupElement] = createSignal<HTMLElement>();
	const overlayScope = useOverlayPortalScope();
	const portalNode = useOverlayPortalNode();
	const positionerContext = useMenuPositionerContext();
	let typeaheadQuery = "";
	let typeaheadCharacterCount = 0;
	let typeaheadResetTimer: number | undefined;

	const resetTypeahead = () => {
		typeaheadQuery = "";
		typeaheadCharacterCount = 0;
		typeaheadResetTimer = undefined;
	};

	createFocusScope({
		active: context.present,
		initialFocusActive: context.open,
		container: popupElement,
		branches: () => getOverlayPortalDescendants(portalNode),
		trapped: () => context.kind === "context-menu" && !context.isSubmenu,
		initialFocus: () => {
			if (context.initialFocus() === false) return false;
			if (context.initialFocus() === "popup") return popupElement();
			const items = getNavigableMenuItems(popupElement());
			return context.initialFocus() === "first" ? items[0] : items[items.length - 1];
		},
		returnFocus: () => (context.restoreFocus() ? context.returnFocusElement() : false),
		scope: () => overlayScope,
	});

	createEffect(() => {
		if (!context.open()) return;
		const popup = popupElement();
		if (!popup) return;
		// Reversing an exit can retain DOM focus without firing another focus event.
		const focusedElement = popup.ownerDocument.activeElement;
		context.setActiveItem(
			getNavigableMenuItems(popup).find((item) => item.contains(focusedElement)) ?? null,
		);
	});

	onCleanup(() => {
		if (typeaheadResetTimer !== undefined) {
			popupElement()?.ownerDocument.defaultView?.clearTimeout(typeaheadResetTimer);
		}
		const element = popupElement();
		if (context.popupElement() === element) {
			context.setActiveItem(null);
			context.setPopupElement(undefined);
		}
	});

	const handleKeyDown: JSX.EventHandler<HTMLDivElement, KeyboardEvent> = (event) => {
		if (callHandler(event, local.onKeyDown)) return;
		if (!context.open()) return;
		context.setPointerNavigation(false);
		const items = getNavigableMenuItems(popupElement());
		if (
			event.key.length === 1 &&
			!event.isComposing &&
			!event.ctrlKey &&
			!event.metaKey &&
			!event.altKey &&
			event.key !== " "
		) {
			event.preventDefault();
			const key = normalizedLabel(event.key);
			typeaheadQuery += key;
			typeaheadCharacterCount += 1;
			const repeatedCharacter = typeaheadQuery === key.repeat(typeaheadCharacterCount);
			focusTypeaheadMatch(
				items,
				context.activeItem(),
				repeatedCharacter ? key : typeaheadQuery,
				repeatedCharacter,
			);

			const ownerWindow = popupElement()?.ownerDocument.defaultView;
			if (typeaheadResetTimer !== undefined) ownerWindow?.clearTimeout(typeaheadResetTimer);
			typeaheadResetTimer = ownerWindow?.setTimeout(resetTypeahead, 500);
			return;
		}

		switch (event.key) {
			case "ArrowDown":
				event.preventDefault();
				focusRelativeItem(items, context.activeItem(), 1, context.loopFocus());
				break;
			case "ArrowUp":
				event.preventDefault();
				focusRelativeItem(items, context.activeItem(), -1, context.loopFocus());
				break;
			case "Home":
				event.preventDefault();
				items[0]?.focus({ preventScroll: true });
				break;
			case "End":
				event.preventDefault();
				items[items.length - 1]?.focus({ preventScroll: true });
				break;
			case "Enter":
			case " ": {
				const target = event.target;
				if (!(target instanceof HTMLElement) || !isMenuItem(target)) break;
				event.preventDefault();
				target.click();
				break;
			}
			case "Tab":
				context.closeTree(false);
				break;
			case "ArrowLeft":
				if (!context.isSubmenu) break;
				event.preventDefault();
				context.setOpen(false, { restoreFocus: true });
				break;
		}
	};

	const handlePointerEnter: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerEnter)) return;
		if (context.isSubmenu) context.cancelTreeHoverTimers();
	};

	const handlePointerLeave: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerLeave)) return;
		if (context.isSubmenu) context.scheduleClose();
	};

	const handlePointerMove: JSX.EventHandler<HTMLDivElement, PointerEvent> = (event) => {
		if (callHandler(event, local.onPointerMove) || event.pointerType === "touch") return;
		context.setPointerNavigation(true);
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			setPopupElement(element);
			context.setPopupElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(
			others,
			getOpenTransitionStateProps({
				open: context.open,
				present: context.present,
				status: context.transitionStatus,
			}),
			{
				get ["data-side"]() {
					return positionerContext.side();
				},
				get ["data-align"]() {
					return positionerContext.align();
				},
				get id() {
					return local.id ?? context.popupId;
				},
				get role() {
					return local.role ?? "menu";
				},
				get tabIndex() {
					return local.tabIndex ?? -1;
				},
				get ["aria-labelledby"]() {
					return local["aria-labelledby"] ?? context.triggerElement()?.id;
				},
				get ["aria-orientation"]() {
					return local["aria-orientation"] ?? "vertical";
				},
				onKeyDown: handleKeyDown,
				onPointerEnter: handlePointerEnter,
				onPointerMove: handlePointerMove,
				onPointerLeave: handlePointerLeave,
			},
		),
	});

	return <>{element()}</>;
}

export namespace MenuPopup {
	export type Props = MenuPopupProps;
}
