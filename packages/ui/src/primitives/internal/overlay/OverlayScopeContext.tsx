import { type Accessor, createContext, useContext } from "solid-js";

/** Logical and DOM boundaries inherited by an overlay. */
export interface OverlayScopeContextValue {
	key: object;
	/** Returns whether a target belongs to the scope's content or portalled overlays. */
	contains: (target: EventTarget | null) => boolean;
	/** Includes broader window chrome when routing Escape. */
	containsEscapeTarget: (target: EventTarget | null) => boolean;
	/** Adds a portalled subtree to the logical scope for its mounted lifetime. */
	registerPortalContainer: (container: HTMLElement) => () => void;
	/** Returns every portal subtree currently registered in this scope. */
	portalContainers: Accessor<readonly HTMLElement[]>;
	portalContainer: Accessor<HTMLElement | ShadowRoot | undefined>;
	interactionRoot: Accessor<HTMLElement | undefined>;
	scrollLockTarget: Accessor<HTMLElement | undefined>;
	collisionBoundary: Accessor<HTMLElement | undefined>;
}

export const OverlayScopeContext = createContext<OverlayScopeContextValue>();

/** Returns the closest overlay scope, if one exists. */
export function useOverlayScopeContext(): OverlayScopeContextValue | undefined {
	return useContext(OverlayScopeContext);
}
