import type {
	ManagedHistoryController,
	ManagedHistoryEntry,
	ManagedHistoryMutation,
	ManagedMemoryHistory,
} from "./createManagedMemoryHistory.ts";

const STATE_SOURCE = "@sos/router";
const STATE_VERSION = 1;

export interface RouterHostLocation {
	readonly scopeKey: string;
	readonly href: string;
}

export interface RouterHostScopeRegistration {
	readonly scopeId: string;
	readonly scopeKey: string;
	readonly history: ManagedMemoryHistory;
}

export type RouterHostState =
	| {
			readonly source: typeof STATE_SOURCE;
			readonly version: typeof STATE_VERSION;
			readonly type: "boundary";
	  }
	| {
			readonly source: typeof STATE_SOURCE;
			readonly version: typeof STATE_VERSION;
			readonly type: "route";
			readonly scopeId: string;
			readonly scopeKey: string;
			readonly index: number;
			readonly href: string;
	  };

export interface RouterHostPlatform {
	readonly href: () => string;
	readonly state: () => unknown;
	pushState: (state: RouterHostState, href: string) => void;
	replaceState: (state: RouterHostState, href: string) => void;
	go: (delta: number) => void;
	listen: (listener: (state: unknown) => void) => () => void;
}

export interface RouterHostCoordinatorOptions {
	readonly platform: RouterHostPlatform;
	readonly boundaryHref: string;
	readonly encodeLocation: (location: RouterHostLocation) => string;
	readonly decodeLocation: (url: URL) => RouterHostLocation | undefined;
}

interface ProjectedScope {
	readonly scopeId: string;
	readonly scopeKey: string;
	readonly index: number;
}

function isRouterHostState(value: unknown): value is RouterHostState {
	if (typeof value !== "object" || value === null) return false;
	const state = value as Partial<RouterHostState>;
	if (state.source !== STATE_SOURCE || state.version !== STATE_VERSION) return false;
	if (state.type === "boundary") return true;
	return (
		state.type === "route" &&
		typeof state.scopeId === "string" &&
		typeof state.scopeKey === "string" &&
		Number.isInteger(state.index) &&
		state.index! >= 0 &&
		typeof state.href === "string"
	);
}

function isBoundaryState(value: unknown): value is Extract<RouterHostState, { type: "boundary" }> {
	return isRouterHostState(value) && value.type === "boundary";
}

function isRouteState(
	value: unknown,
	scopeId: string,
	scopeKey: string,
	index: number,
): value is Extract<RouterHostState, { type: "route" }> {
	return (
		isRouterHostState(value) &&
		value.type === "route" &&
		value.scopeId === scopeId &&
		value.scopeKey === scopeKey &&
		value.index === index
	);
}

function createBoundaryState(): RouterHostState {
	return { source: STATE_SOURCE, version: STATE_VERSION, type: "boundary" };
}

function createRouteState(
	registration: RouterHostScopeRegistration,
	entry: ManagedHistoryEntry,
	index: number,
): RouterHostState {
	// User route state stays in managed memory; browser state only contains
	// clone-safe coordination metadata needed to handle popstate.
	return {
		source: STATE_SOURCE,
		version: STATE_VERSION,
		type: "route",
		scopeId: registration.scopeId,
		scopeKey: registration.scopeKey,
		index,
		href: entry.value,
	};
}

function isRouteMutation(
	mutation: ManagedHistoryMutation,
): mutation is Extract<ManagedHistoryMutation, { type: "push" | "replace" }> {
	return mutation.type === "push" || mutation.type === "replace";
}

export interface RouterHostCoordinator {
	initialize: () => RouterHostLocation | undefined;
	start: () => () => void;
	registerScope: (registration: RouterHostScopeRegistration) => () => void;
	setActiveScope: (scopeId: string | undefined) => void;
	/** Appends a scope-local URL without changing the active scope or scrolling the document. */
	push: (scopeId: string, href: string) => void;
	claimInitialLocation: (scopeKey: string) => RouterHostLocation | undefined;
}

export function createRouterHostCoordinator(
	options: RouterHostCoordinatorOptions,
): RouterHostCoordinator {
	const registrations = new Map<string, RouterHostScopeRegistration>();
	let desiredScopeId: string | undefined;
	let projectedScope: ProjectedScope | undefined;
	let initialLocation: RouterHostLocation | undefined;
	let projectionRunning = false;
	let projectionRequested = false;
	let pendingTraversal:
		| {
				readonly matches: (state: unknown) => boolean;
				readonly resolve: (matched: boolean) => void;
		  }
		| undefined;
	let traversalQueue = Promise.resolve();
	let queuedTraversalCount = 0;
	const pendingHistoryTraversals = new Set<string>();

	const externalHref = (registration: RouterHostScopeRegistration, entry: ManagedHistoryEntry) =>
		options.encodeLocation({ scopeKey: registration.scopeKey, href: entry.value });

	const writeMutation = (
		registration: RouterHostScopeRegistration,
		mutation: ManagedHistoryMutation,
	) => {
		if (!isRouteMutation(mutation)) return;
		if (projectionRunning) {
			if (desiredScopeId === registration.scopeId) projectionRequested = true;
			return;
		}
		if (projectedScope?.scopeId !== registration.scopeId) return;

		const state = createRouteState(registration, mutation.entry, mutation.index);
		const href = externalHref(registration, mutation.entry);
		if (mutation.type === "push") options.platform.pushState(state, href);
		else options.platform.replaceState(state, href);
		projectedScope = {
			scopeId: registration.scopeId,
			scopeKey: registration.scopeKey,
			index: mutation.index,
		};
	};

	const requestTraversal = (
		registration: RouterHostScopeRegistration,
		mutation: Extract<ManagedHistoryMutation, { type: "traverse" }>,
	): boolean => {
		if (projectionRunning) {
			if (desiredScopeId === registration.scopeId) projectionRequested = true;
			return false;
		}
		if (projectedScope?.scopeId !== registration.scopeId) return false;
		if (pendingHistoryTraversals.has(registration.scopeId)) return true;

		pendingHistoryTraversals.add(registration.scopeId);
		void traverseBrowser(mutation.delta, (state) =>
			isRouteState(state, registration.scopeId, registration.scopeKey, mutation.index),
		).then(
			(matched) => {
				pendingHistoryTraversals.delete(registration.scopeId);
				if (!matched) {
					scheduleProjection();
					return;
				}
				projectedScope = {
					scopeId: registration.scopeId,
					scopeKey: registration.scopeKey,
					index: mutation.index,
				};
				registration.history.commitTraversal(mutation.index);
			},
			() => pendingHistoryTraversals.delete(registration.scopeId),
		);
		return true;
	};

	const attachController = (registration: RouterHostScopeRegistration) => {
		const controller: ManagedHistoryController = {
			beforeMutation: (mutation) => writeMutation(registration, mutation),
			requestTraversal: (mutation) => requestTraversal(registration, mutation),
		};
		registration.history.setController(controller);
	};

	const traverseBrowser = (
		delta: number,
		matches: (state: unknown) => boolean,
	): Promise<boolean> => {
		queuedTraversalCount += 1;
		const traversal = traversalQueue.then(
			() =>
				new Promise<boolean>((resolve) => {
					pendingTraversal = { matches, resolve };
					options.platform.go(delta);
				}),
		);
		traversalQueue = traversal.then(
			() => {
				queuedTraversalCount -= 1;
			},
			() => {
				queuedTraversalCount -= 1;
			},
		);
		return traversal;
	};

	const projectDesiredScope = async (force = false) => {
		if (projectionRunning) {
			projectionRequested = true;
			return;
		}

		projectionRunning = true;
		if (queuedTraversalCount > 0) await traversalQueue;
		const scopeId = desiredScopeId;
		let projectionInterrupted = false;
		try {
			if (!scopeId) {
				if (projectedScope) {
					const reachedBoundary = await traverseBrowser(
						-(projectedScope.index + 1),
						isBoundaryState,
					);
					if (reachedBoundary) {
						options.platform.replaceState(createBoundaryState(), options.boundaryHref);
						projectedScope = undefined;
					} else {
						projectionInterrupted = true;
						projectionRequested = true;
					}
				}
			} else {
				const registration = registrations.get(scopeId);
				const needsProjection =
					registration &&
					(projectedScope?.scopeId !== scopeId ||
						projectedScope.scopeKey !== registration.scopeKey ||
						force);
				if (registration && needsProjection) {
					if (projectedScope) {
						const reachedBoundary = await traverseBrowser(
							-(projectedScope.index + 1),
							isBoundaryState,
						);
						if (!reachedBoundary) {
							projectionInterrupted = true;
							projectionRequested = true;
						}
					}

					if (!projectionInterrupted) {
						const snapshot = registration.history.getSnapshot();
						const firstEntry = snapshot.entries[0]!;
						// Keep the internal boundary at the same URL as the first route. Native
						// Back can then bounce without exposing the host URL or changing scopes.
						options.platform.replaceState(
							createBoundaryState(),
							externalHref(registration, firstEntry),
						);
						for (let index = 0; index < snapshot.entries.length; index += 1) {
							const entry = snapshot.entries[index]!;
							options.platform.pushState(
								createRouteState(registration, entry, index),
								externalHref(registration, entry),
							);
						}

						const lastIndex = snapshot.entries.length - 1;
						if (snapshot.index !== lastIndex) {
							const reachedIndex = await traverseBrowser(snapshot.index - lastIndex, (state) =>
								isRouteState(state, scopeId, registration.scopeKey, snapshot.index),
							);
							if (!reachedIndex) {
								projectionInterrupted = true;
								projectionRequested = true;
							}
						}
						if (!projectionInterrupted) {
							projectedScope = {
								scopeId,
								scopeKey: registration.scopeKey,
								index: snapshot.index,
							};
						}
					}
				}
			}
		} finally {
			projectionRunning = false;
		}

		const forceNextProjection = projectionRequested;
		if (desiredScopeId !== scopeId || projectionRequested) {
			projectionRequested = false;
			await projectDesiredScope(forceNextProjection);
		}
	};

	const scheduleProjection = () => {
		void projectDesiredScope();
	};

	const handlePopState = (value: unknown) => {
		if (pendingTraversal) {
			const { matches, resolve } = pendingTraversal;
			pendingTraversal = undefined;
			const matched = matches(value);
			resolve(matched);
			if (matched) return;
		}

		if (!isRouterHostState(value)) {
			projectedScope = undefined;
			if (projectionRunning) projectionRequested = true;
			return;
		}
		if (value.type === "boundary") {
			if (projectionRunning) {
				projectedScope = undefined;
				projectionRequested = true;
				return;
			}
			if (projectedScope) {
				const scope = projectedScope;
				// Browser traversal cannot be cancelled. Return to the route entry that
				// initiated it so Back at the first scope route behaves as a no-op.
				void traverseBrowser(scope.index + 1, (state) =>
					isRouteState(state, scope.scopeId, scope.scopeKey, scope.index),
				).then((matched) => {
					if (!matched) {
						scheduleProjection();
						return;
					}
					projectedScope = scope;
					registrations.get(scope.scopeId)?.history.commitTraversal(scope.index);
				});
				return;
			}
			desiredScopeId = undefined;
			projectedScope = undefined;
			return;
		}

		projectedScope = {
			scopeId: value.scopeId,
			scopeKey: value.scopeKey,
			index: value.index,
		};
		const registration = registrations.get(value.scopeId);
		if (
			registration &&
			registration.scopeKey === value.scopeKey &&
			desiredScopeId === value.scopeId
		) {
			registration.history.commitTraversal(value.index);
		} else {
			// A route entry whose Scope no longer exists is stale. Reproject the
			// host-selected Scope (or the boundary) instead of fabricating a
			// one-entry memory history with the stale browser cursor.
			scheduleProjection();
		}
	};

	return {
		initialize: () => {
			const url = new URL(options.platform.href());
			initialLocation = options.decodeLocation(url);
			options.platform.replaceState(createBoundaryState(), options.boundaryHref);
			projectedScope = undefined;
			return initialLocation;
		},
		start: () => options.platform.listen(handlePopState),
		registerScope: (registration) => {
			const current = registrations.get(registration.scopeId);
			if (current && current !== registration) {
				throw new Error(`RouterHost scope "${registration.scopeId}" is already registered.`);
			}
			registrations.set(registration.scopeId, registration);
			attachController(registration);
			scheduleProjection();
			return () => {
				if (registrations.get(registration.scopeId) !== registration) return;
				registration.history.setController(undefined);
				registrations.delete(registration.scopeId);
			};
		},
		setActiveScope: (scopeId) => {
			desiredScopeId = scopeId;
			scheduleProjection();
		},
		push: (scopeId, href) => {
			registrations.get(scopeId)!.history.solid.set({ value: href, scroll: false });
		},
		claimInitialLocation: (scopeKey) => {
			if (initialLocation?.scopeKey !== scopeKey) return undefined;
			const claimed = initialLocation;
			initialLocation = undefined;
			return claimed;
		},
	};
}
