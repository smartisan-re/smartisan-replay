import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createManagedMemoryHistory } from "../history/createManagedMemoryHistory.ts";
import {
	createRouterHostCoordinator,
	type RouterHostPlatform,
	type RouterHostState,
} from "../history/createRouterHostCoordinator.ts";
import {
	decodeRouterHostLocation,
	encodeRouterHostLocation,
	ROUTER_HOST_BOUNDARY_HREF,
} from "../RouterHost/routerHostLocation.ts";

class TestHistoryPlatform implements RouterHostPlatform {
	entries: Array<{ href: string; state: unknown }>;
	index = 0;
	listeners = new Set<(state: unknown) => void>();
	goDeltas: number[] = [];

	constructor(href = "https://desktop.test/") {
		this.entries = [{ href, state: null }];
	}

	href = () => this.entries[this.index]!.href;
	state = () => this.entries[this.index]!.state;

	pushState = (state: RouterHostState, href: string) => {
		this.entries.splice(this.index + 1, this.entries.length - this.index, {
			href: new URL(href, this.href()).href,
			state,
		});
		this.index += 1;
	};

	replaceState = (state: RouterHostState, href: string) => {
		this.entries[this.index] = { href: new URL(href, this.href()).href, state };
	};

	commitGo = (delta: number) => {
		const nextIndex = Math.max(0, Math.min(this.index + delta, this.entries.length - 1));
		if (nextIndex === this.index) return;
		this.index = nextIndex;
		for (const listener of this.listeners) listener(this.state());
	};
	go = (delta: number) => {
		this.goDeltas.push(delta);
		this.commitGo(delta);
	};

	listen = (listener: (state: unknown) => void) => {
		this.listeners.add(listener);
		return () => this.listeners.delete(listener);
	};
}

class AsyncTestHistoryPlatform extends TestHistoryPlatform {
	go = (delta: number) => {
		this.goDeltas.push(delta);
		queueMicrotask(() => this.commitGo(delta));
	};
}

class ControlledTestHistoryPlatform extends TestHistoryPlatform {
	autoCommit = true;

	go = (delta: number) => {
		this.goDeltas.push(delta);
		if (this.autoCommit) this.commitGo(delta);
	};
}

function createCoordinator(platform: TestHistoryPlatform) {
	return createRouterHostCoordinator({
		platform,
		boundaryHref: ROUTER_HOST_BOUNDARY_HREF,
		encodeLocation: encodeRouterHostLocation,
		decodeLocation: decodeRouterHostLocation,
	});
}

async function flushProjection(): Promise<void> {
	await new Promise<void>((resolve) => setImmediate(resolve));
}

void describe("createRouterHostCoordinator", () => {
	void it("claims a direct scope URL and establishes an internal boundary", () => {
		const platform = new TestHistoryPlatform("https://desktop.test/note/notes/a?mode=edit");
		const coordinator = createCoordinator(platform);

		assert.deepEqual(coordinator.initialize(), {
			scopeKey: "note",
			href: "/notes/a?mode=edit",
		});
		assert.equal(platform.href(), "https://desktop.test/");
		assert.equal((platform.state() as RouterHostState).type, "boundary");
		assert.deepEqual(coordinator.claimInitialLocation("note"), {
			scopeKey: "note",
			href: "/notes/a?mode=edit",
		});
		assert.equal(coordinator.claimInitialLocation("note"), undefined);
	});

	void it("writes active navigation and follows native browser traversal", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		const stop = coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.setActiveScope("note-window");

		noteHistory.solid.set({
			value: "/notes/b",
			state: { source: "list" },
			scroll: false,
		});
		assert.equal(platform.href(), "https://desktop.test/note/notes/b");
		assert.equal(platform.entries.length, 3);
		assert.equal(noteHistory.getSnapshot().index, 1);
		assert.equal("routeState" in (platform.state() as object), false);

		platform.go(-1);
		assert.equal(platform.href(), "https://desktop.test/note/notes/a");
		assert.equal(noteHistory.getSnapshot().index, 0);
		platform.go(-1);
		await flushProjection();
		assert.equal(platform.href(), "https://desktop.test/note/notes/a");
		assert.equal(noteHistory.getSnapshot().index, 0);

		noteHistory.solid.go(1);
		await flushProjection();
		assert.equal(platform.href(), "https://desktop.test/note/notes/b");
		assert.equal(noteHistory.getSnapshot().index, 1);
		stop();
	});

	void it("pushes identical host URLs as distinct history entries", () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const history = createManagedMemoryHistory("/community");
		coordinator.registerScope({ scopeId: "store-window", scopeKey: "app-store", history });
		coordinator.setActiveScope("store-window");

		const href = "/search?query=chat#results";
		coordinator.push("store-window", href);
		coordinator.push("store-window", href);

		platform.go(-1);
		assert.equal(history.solid.get(), href);
		platform.go(-1);
		assert.equal(history.solid.get(), "/community");
	});

	void it("pushes to the specified inactive scope even when both scopes share a key", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const first = createManagedMemoryHistory("/notes/a");
		const second = createManagedMemoryHistory("/notes/b");
		coordinator.registerScope({ scopeId: "first", scopeKey: "note", history: first });
		coordinator.registerScope({ scopeId: "second", scopeKey: "note", history: second });
		coordinator.setActiveScope("first");

		coordinator.push("second", "/notes/c");
		assert.equal(second.solid.get(), "/notes/c");
		assert.equal(first.solid.get(), "/notes/a");
		assert.equal(platform.href(), "https://desktop.test/note/notes/a");

		coordinator.setActiveScope("second");
		await flushProjection();
		assert.equal(platform.href(), "https://desktop.test/note/notes/c");
	});

	void it("replaces the controlled browser segment when the active scope changes", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});

		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });
		storeHistory.solid.set({ value: "/apps/123", scroll: false });

		coordinator.setActiveScope("store-window");
		await flushProjection();
		assert.deepEqual(
			platform.entries.map((entry) => new URL(entry.href).pathname),
			["/app-store/", "/app-store/", "/app-store/apps/123"],
		);

		coordinator.setActiveScope("note-window");
		await flushProjection();
		assert.deepEqual(
			platform.entries.map((entry) => new URL(entry.href).pathname),
			["/note/notes/a", "/note/notes/a", "/note/notes/b"],
		);

		platform.go(-1);
		assert.equal(noteHistory.getSnapshot().index, 0);
		assert.equal(noteHistory.solid.get(), "/notes/a");
	});

	void it("preserves a scope's forward cursor when restoring its history", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});

		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });
		noteHistory.solid.set({ value: "/notes/c", scroll: false });
		noteHistory.solid.go(-1);
		coordinator.setActiveScope("store-window");
		await flushProjection();
		coordinator.setActiveScope("note-window");
		await flushProjection();

		assert.equal(new URL(platform.href()).pathname, "/note/notes/b");
		assert.equal(noteHistory.canGoForward(), true);
		platform.go(1);
		assert.equal(noteHistory.solid.get(), "/notes/c");
	});

	void it("reprojects navigation that occurs while switching scopes", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/community");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});

		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });
		coordinator.setActiveScope("store-window");
		storeHistory.solid.set({ value: "/community/project", scroll: false });
		await flushProjection();

		assert.deepEqual(
			platform.entries.map((entry) => new URL(entry.href).pathname),
			["/app-store/community", "/app-store/community", "/app-store/community/project"],
		);
		assert.equal(new URL(platform.href()).pathname, "/app-store/community/project");
	});

	void it("serializes a scope switch behind an in-flight boundary bounce", async () => {
		const platform = new AsyncTestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/community");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		platform.go(-2);
		await Promise.resolve();
		coordinator.setActiveScope("store-window");
		await flushProjection();

		assert.deepEqual(
			platform.entries.map((entry) => new URL(entry.href).pathname),
			["/app-store/community", "/app-store/community"],
		);
		assert.equal(new URL(platform.href()).pathname, "/app-store/community");
	});

	void it("computes a scope switch after an in-flight route traversal", async () => {
		const platform = new AsyncTestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/community");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		noteHistory.solid.go(-1);
		coordinator.setActiveScope("store-window");
		await flushProjection();

		assert.deepEqual(platform.goDeltas, [-1, -1]);
		assert.equal(new URL(platform.href()).pathname, "/app-store/community");
	});

	void it("reconciles when a traversal lands on an unexpected entry", async () => {
		const platform = new ControlledTestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const storeHistory = createManagedMemoryHistory("/community");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.registerScope({
			scopeId: "store-window",
			scopeKey: "app-store",
			history: storeHistory,
		});
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		platform.autoCommit = false;
		coordinator.setActiveScope("store-window");
		platform.commitGo(-1);
		platform.autoCommit = true;
		await flushProjection();

		assert.equal(new URL(platform.href()).pathname, "/app-store/community");
		assert.equal(storeHistory.solid.get(), "/community");
	});

	void it("rejects a route entry whose scope key no longer matches its scope id", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		coordinator.registerScope({ scopeId: "main", scopeKey: "note", history: noteHistory });
		coordinator.setActiveScope("main");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });
		const staleState = platform.entries[1]!.state as Extract<RouterHostState, { type: "route" }>;
		platform.entries[1]!.state = { ...staleState, scopeKey: "settings" };

		platform.go(-1);
		await flushProjection();

		assert.equal(noteHistory.solid.get(), "/notes/b");
		assert.equal(new URL(platform.href()).pathname, "/note/notes/b");
	});

	void it("returns to the root URL when no scope remains active", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		coordinator.setActiveScope(undefined);
		await flushProjection();

		assert.equal(platform.href(), "https://desktop.test/");
		assert.equal((platform.state() as RouterHostState).type, "boundary");
	});

	void it("rejects forward entries for a Scope that has been unregistered", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		const unregister = coordinator.registerScope({
			scopeId: "note-window",
			scopeKey: "note",
			history: noteHistory,
		});
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		unregister();
		coordinator.setActiveScope(undefined);
		await flushProjection();
		platform.go(2);
		await flushProjection();

		assert.equal(platform.href(), "https://desktop.test/");
		assert.equal((platform.state() as RouterHostState).type, "boundary");
	});

	void it("does not cross the internal boundary through native Back", async () => {
		const platform = new TestHistoryPlatform();
		const coordinator = createCoordinator(platform);
		coordinator.initialize();
		coordinator.start();
		const noteHistory = createManagedMemoryHistory("/notes/a");
		coordinator.registerScope({ scopeId: "note-window", scopeKey: "note", history: noteHistory });
		coordinator.setActiveScope("note-window");
		noteHistory.solid.set({ value: "/notes/b", scroll: false });

		platform.go(-2);
		await flushProjection();

		assert.equal(platform.href(), "https://desktop.test/note/notes/b");
		assert.equal(noteHistory.solid.get(), "/notes/b");
	});
});
