import { createEffect, onCleanup, onMount, type JSX, type Ref } from "solid-js";
import {
	createRouterHostCoordinator,
	type RouterHostCoordinator,
	type RouterHostPlatform,
	type RouterHostState,
} from "../history/createRouterHostCoordinator.ts";
import {
	decodeRouterHostLocation,
	encodeRouterHostLocation,
	ROUTER_HOST_BOUNDARY_HREF,
} from "./routerHostLocation.ts";
import {
	RouterHostRootContext,
	type RouterHostRootContextValue,
} from "./RouterHostRootContext.tsx";

export interface RouterHostRootProps {
	/** Allows the host to push a location into a registered scope. */
	ref?: Ref<RouterHostRoot.Handle>;
	/** Window router scope currently represented by the browser URL and history. */
	activeScopeId?: string;
	/** Called once on mount with the initial URL's scope key, or undefined for the root path. */
	onInitialScope?: (scopeKey: string | undefined) => void;
	children?: JSX.Element;
}

function createWindowHistoryPlatform(): RouterHostPlatform | undefined {
	if (typeof window === "undefined") return undefined;

	return {
		href: () => window.location.href,
		state: () => window.history.state,
		pushState: (state: RouterHostState, href: string) => {
			window.history.pushState(state, "", href);
		},
		replaceState: (state: RouterHostState, href: string) => {
			window.history.replaceState(state, "", href);
		},
		go: (delta: number) => window.history.go(delta),
		listen: (listener) => {
			const handlePopState = (event: PopStateEvent) => listener(event.state);
			window.addEventListener("popstate", handlePopState);
			return () => window.removeEventListener("popstate", handlePopState);
		},
	};
}

/** Owns the one browser history segment shared by all window-local routers. */
export function RouterHostRoot(props: RouterHostRootProps): JSX.Element {
	const platform = createWindowHistoryPlatform();
	const coordinator = platform
		? createRouterHostCoordinator({
				platform,
				boundaryHref: ROUTER_HOST_BOUNDARY_HREF,
				encodeLocation: encodeRouterHostLocation,
				decodeLocation: decodeRouterHostLocation,
			})
		: undefined;
	const initialLocation = coordinator?.initialize();

	if (coordinator && typeof props.ref === "function") {
		props.ref({ push: coordinator.push });
	}

	const context: RouterHostRootContextValue = {
		claimInitialLocation: (scopeKey) => coordinator?.claimInitialLocation(scopeKey),
		registerScope: (registration) => coordinator?.registerScope(registration) ?? (() => {}),
	};

	createEffect(() => coordinator?.setActiveScope(props.activeScopeId));

	onMount(() => {
		const stop = coordinator?.start();
		props.onInitialScope?.(initialLocation?.scopeKey);
		onCleanup(() => stop?.());
	});

	return (
		<RouterHostRootContext.Provider value={context}>
			{props.children}
		</RouterHostRootContext.Provider>
	);
}

export namespace RouterHostRoot {
	export type Props = RouterHostRootProps;
	export type Handle = Pick<RouterHostCoordinator, "push">;
}
