import { mergeRefs } from "@solid-primitives/refs";
import { type JSX, mergeProps, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import { useMenuRootContext } from "./MenuRootContext.tsx";

export interface MenuTriggerProps extends useRender.ComponentProps<"button"> {}

/** A button that opens and closes the menu. */
export function MenuTrigger(props: MenuTriggerProps): JSX.Element {
	const context = useMenuRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"id",
		"disabled",
		"onClick",
		"onMouseDown",
		"onKeyDown",
	]);

	let triggerElement: HTMLElement | undefined;
	onCleanup(() => {
		if (context.triggerElement() === triggerElement) context.setTriggerElement(undefined);
		if (context.anchorElement() === triggerElement) context.setAnchorElement(undefined);
	});

	const prepareToOpen = (focus: "first" | "last" | false) => {
		if (!triggerElement) return;
		context.setPointerNavigation(focus === false);
		context.setAnchorElement(triggerElement);
		context.setReturnFocusElement(triggerElement);
		context.setOpen(true, { focus, restoreFocus: false });
	};

	const handleClick: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onClick)) return;
		// Mouse clicks are handled on mousedown so a held press can continue into the menu.
		if (event.detail !== 0) return;
		if (context.open()) {
			context.setOpen(false, { restoreFocus: false });
		} else {
			prepareToOpen("first");
		}
	};

	const handleMouseDown: JSX.EventHandler<HTMLButtonElement, MouseEvent> = (event) => {
		if (
			event.button !== 0 ||
			local.disabled ||
			context.disabled() ||
			callHandler(event, local.onMouseDown)
		) {
			return;
		}
		if (context.open()) {
			context.setOpen(false, { restoreFocus: false });
			return;
		}
		context.beginTriggerPress(event, { activationDelay: 200, minimumMovement: 0 });
		prepareToOpen(false);
	};

	const handleKeyDown: JSX.EventHandler<HTMLButtonElement, KeyboardEvent> = (event) => {
		if (local.disabled || context.disabled() || callHandler(event, local.onKeyDown)) return;

		const focus = event.key === "ArrowUp" ? "last" : "first";
		if (!["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) return;
		event.preventDefault();
		context.setPointerNavigation(false);
		if (context.open()) {
			context.focusItem(focus);
		} else {
			prepareToOpen(focus);
		}
	};

	const element = useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLButtonElement) => {
			triggerElement = element;
			context.setTriggerElement(element);
			context.setAnchorElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get id() {
				return local.id ?? context.triggerId;
			},
			get disabled() {
				return local.disabled || context.disabled();
			},
			onClick: handleClick,
			onMouseDown: handleMouseDown,
			onKeyDown: handleKeyDown,
			get ["aria-controls"]() {
				return context.popupId;
			},
			get ["aria-expanded"]() {
				return context.open();
			},
			"aria-haspopup": "menu" as const,
		}),
	});

	return <>{element()}</>;
}

export namespace MenuTrigger {
	export type Props = MenuTriggerProps;
}
