import { mergeRefs } from "@solid-primitives/refs";
import { createSignal, type JSX, onCleanup, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { callHandler } from "../../utils/callHandler.ts";
import {
	OverlayScopeContext,
	type OverlayScopeContextValue,
} from "../internal/overlay/OverlayScopeContext.tsx";
import {
	WindowOverlayScopeContext,
	type WindowOverlayScopeContextValue,
} from "./WindowOverlayScopeContext.tsx";
import { useOptionalWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowOverlayScopeProps extends useRender.ComponentProps<"div"> {}

/** Defines and renders the viewport boundary used by overlays belonging to a window. */
export function WindowOverlayScope(props: WindowOverlayScopeProps): JSX.Element {
	const rootContext = useOptionalWindowRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "onFocusIn"]);
	const [viewportElement, setViewportElement] = createSignal<HTMLElement>();
	const [scopeElement, setScopeElement] = createSignal<HTMLElement>();
	const portalContainers = new Set<HTMLElement>();
	const [portalContainersVersion, setPortalContainersVersion] = createSignal(0);
	const key = {};
	const toNode = (target: EventTarget | null): Node | undefined => {
		const node = target as Node | null;
		return node && typeof node.nodeType === "number" ? node : undefined;
	};
	const contains = (target: EventTarget | null): boolean => {
		const node = toNode(target);
		if (!node) return false;
		const boundary = scopeElement();
		return (
			Boolean(boundary && (node === boundary || boundary.contains(node))) ||
			Array.from(portalContainers).some(
				(container) => node === container || container.contains(node),
			)
		);
	};
	const containsEscapeTarget = (target: EventTarget | null): boolean => {
		const node = toNode(target);
		const popup = rootContext?.popupElement();
		return Boolean(node && popup && (node === popup || popup.contains(node))) || contains(target);
	};

	const windowContext: WindowOverlayScopeContextValue = {
		viewportElement,
		setViewportElement,
		scopeElement,
		setScopeElement,
	};
	const overlayContext: OverlayScopeContextValue = {
		key,
		contains,
		containsEscapeTarget,
		registerPortalContainer: (container) => {
			portalContainers.add(container);
			setPortalContainersVersion((version) => version + 1);
			return () => {
				if (!portalContainers.delete(container)) return;
				setPortalContainersVersion((version) => version + 1);
			};
		},
		portalContainers: () => {
			portalContainersVersion();
			return Array.from(portalContainers);
		},
		portalContainer: scopeElement,
		interactionRoot: viewportElement,
		scrollLockTarget: viewportElement,
		collisionBoundary: viewportElement,
	};

	let renderedScopeElement: HTMLElement | undefined;
	onCleanup(() => {
		if (scopeElement() === renderedScopeElement) setScopeElement(undefined);
	});
	const handleFocusIn: JSX.EventHandler<HTMLDivElement, FocusEvent> = (event) => {
		if (callHandler(event, local.onFocusIn)) return;
		if (event.target instanceof HTMLElement) {
			rootContext?.setLastContentFocusElement(event.target);
		}
	};

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => {
			renderedScopeElement = element;
			setScopeElement(element);
		}, local.ref),
		get children() {
			return local.children;
		},
		props: {
			...others,
			"data-window-overlay-scope": "",
			onFocusIn: handleFocusIn,
		} as JSX.HTMLAttributes<HTMLDivElement>,
	});

	return (
		<WindowOverlayScopeContext.Provider value={windowContext}>
			<OverlayScopeContext.Provider value={overlayContext}>
				{element()}
			</OverlayScopeContext.Provider>
		</WindowOverlayScopeContext.Provider>
	);
}

export namespace WindowOverlayScope {
	export type Props = WindowOverlayScopeProps;
}
