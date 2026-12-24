import { mergeRefs } from "@solid-primitives/refs";
import {
	createMemo,
	createEffect,
	createSignal,
	type Accessor,
	type JSX,
	mergeProps,
	onCleanup,
	Show,
	splitProps,
} from "solid-js";
import { Portal, spread } from "solid-js/web";
import { useRender } from "../../../hooks/useRender.tsx";
import { createOverlayPortalRegistration } from "./createOverlayPortalRegistration.ts";
import {
	OverlayPortalContext,
	registerOverlayPortalNode,
	type OverlayPortalNode,
	useOverlayPortalNode,
} from "./OverlayPortalContext.tsx";
import type { OverlayScopeContextValue } from "./OverlayScopeContext.tsx";

export interface OverlayPortalCoreProps extends Omit<useRender.ComponentProps<"div">, "render"> {
	enabled: Accessor<boolean>;
	container?: HTMLElement | ShadowRoot | null;
	scope?: OverlayScopeContextValue;
	onElementChange?: (element: HTMLElement | undefined) => void;
}

/** Shared mount, registration, and logical-parent behavior for public overlay portals. */
export function OverlayPortalCore(props: OverlayPortalCoreProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"enabled",
		"children",
		"container",
		"onElementChange",
		"ref",
		"scope",
	]);
	const [portalElement, setPortalElement] = createSignal<HTMLElement>();
	let unregisterPortalNode: (() => void) | undefined;
	const parentNode = useOverlayPortalNode();
	const portalNode: OverlayPortalNode = {
		container: portalElement,
		parent: parentNode,
		children: new Set(),
	};
	parentNode?.children.add(portalNode);
	const clearPortalElement = () => {
		if (!portalElement()) return;
		unregisterPortalNode?.();
		unregisterPortalNode = undefined;
		setPortalElement(undefined);
		local.onElementChange?.(undefined);
	};

	createOverlayPortalRegistration(() => local.scope, portalElement);
	createEffect(() => {
		if (!local.enabled()) clearPortalElement();
	});
	onCleanup(() => {
		clearPortalElement();
		parentNode?.children.delete(portalNode);
	});

	const portalProps = mergeProps(others, { "data-overlay-portal": "" });
	const portalRef = mergeRefs((element: HTMLDivElement) => {
		// Solid requires its Portal wrapper. Apply the public DOM props to that wrapper
		// so the primitive does not introduce a second container element.
		spread(element, portalProps, false, true);
		unregisterPortalNode?.();
		unregisterPortalNode = registerOverlayPortalNode(element, portalNode);
		setPortalElement(element);
		local.onElementChange?.(element);
	}, local.ref);

	const portalContainer = createMemo(() => {
		if (!local.enabled()) return undefined;
		if (local.container != null) return local.container;
		if (local.scope) return local.scope.portalContainer();
		return typeof document === "undefined" ? undefined : document.body;
	});

	return (
		<Show when={portalContainer()}>
			{(mount) => (
				<Portal mount={mount()} ref={portalRef}>
					<OverlayPortalContext.Provider value={{ node: portalNode, scope: local.scope }}>
						{local.children as JSX.Element}
					</OverlayPortalContext.Provider>
				</Portal>
			)}
		</Show>
	);
}
