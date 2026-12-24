import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createManagedMemoryHistory } from "../history/createManagedMemoryHistory.ts";

void describe("createManagedMemoryHistory", () => {
	void it("pushes, replaces, and truncates forward entries", () => {
		const history = createManagedMemoryHistory("/notes/a");
		history.solid.set({ value: "/notes/b", state: { source: "list" }, scroll: false });
		history.solid.set({ value: "/notes/c", scroll: false });
		history.solid.go(-1);
		history.solid.set({ value: "/notes/d", scroll: false });
		history.solid.set({ value: "/notes/d?mode=edit", replace: true, scroll: false });

		const snapshot = history.getSnapshot();
		assert.equal(snapshot.index, 2);
		assert.deepEqual(
			snapshot.entries.map((entry) => entry.value),
			["/notes/a", "/notes/b", "/notes/d?mode=edit"],
		);
		assert.equal(history.canGoBack(), true);
		assert.equal(history.canGoForward(), false);
	});

	void it("restores entry state when traversing", () => {
		const history = createManagedMemoryHistory("/");
		const changes: unknown[] = [];
		history.solid.listen((change) => changes.push(change));
		history.solid.set({ value: "/notes/a", state: { noteId: "a" }, scroll: false });
		history.solid.set({ value: "/notes/b", state: { noteId: "b" }, scroll: false });
		changes.length = 0;

		history.solid.go(-1);

		assert.deepEqual(changes, [{ value: "/notes/a", state: { noteId: "a" } }]);
	});

	void it("lets a controller defer active traversal until the browser commits it", () => {
		const history = createManagedMemoryHistory("/");
		history.solid.set({ value: "/notes/a", scroll: false });
		const requests: number[] = [];
		history.setController({
			requestTraversal: (mutation) => {
				requests.push(mutation.index);
				return true;
			},
		});

		history.solid.go(-1);
		assert.equal(history.getSnapshot().index, 1);
		assert.deepEqual(requests, [0]);

		history.commitTraversal(0);
		assert.equal(history.getSnapshot().index, 0);
	});

	void it("runs browser mutation interception before committing memory", () => {
		const history = createManagedMemoryHistory("/");
		let indexDuringInterception: number | undefined;
		history.setController({
			beforeMutation: () => {
				indexDuringInterception = history.getSnapshot().index;
			},
		});

		history.solid.set({ value: "/notes/a", scroll: false });

		assert.equal(indexDuringInterception, 0);
		assert.equal(history.getSnapshot().index, 1);
	});
});
