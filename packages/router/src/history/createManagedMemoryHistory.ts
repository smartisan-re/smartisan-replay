import type { LocationChange, MemoryHistory as SolidMemoryHistory } from "@solidjs/router";

export interface ManagedHistoryEntry {
	readonly value: string;
	readonly state?: unknown;
}

export interface ManagedHistorySnapshot {
	readonly entries: readonly ManagedHistoryEntry[];
	readonly index: number;
}

export interface ManagedHistoryInitialEntry {
	readonly value: string;
	readonly state?: unknown;
}

export type ManagedHistoryMutation =
	| {
			readonly type: "push" | "replace";
			readonly entry: ManagedHistoryEntry;
			readonly index: number;
			readonly scroll: boolean;
	  }
	| {
			readonly type: "traverse";
			readonly entry: ManagedHistoryEntry;
			readonly index: number;
			readonly delta: number;
	  };

export interface ManagedHistoryController {
	beforeMutation?: (
		mutation: Extract<ManagedHistoryMutation, { type: "push" | "replace" }>,
	) => void;
	requestTraversal?: (mutation: Extract<ManagedHistoryMutation, { type: "traverse" }>) => boolean;
}

type HistoryValue = string | LocationChange;
type HistoryListener = (value: HistoryValue) => void;

export interface ManagedMemoryHistory {
	readonly solid: SolidMemoryHistory;
	getSnapshot: () => ManagedHistorySnapshot;
	canGoBack: () => boolean;
	canGoForward: () => boolean;
	commitTraversal: (index: number) => void;
	setController: (controller: ManagedHistoryController | undefined) => void;
}

function createEntry(value: string, state?: unknown): ManagedHistoryEntry {
	return { value, state };
}

function scrollToLocation(value: string): void {
	if (typeof document === "undefined") return;

	const hash = value.split("#")[1] ?? "";
	const element = hash ? document.getElementById(hash) : null;
	if (element) {
		element.scrollIntoView();
	} else if (typeof window !== "undefined") {
		window.scrollTo(0, 0);
	}
}

/**
 * Solid Router's memory history stores the same values internally, but does not
 * expose its entries or cursor. This compatible implementation keeps that state
 * observable so a desktop-level coordinator can project it into browser history.
 */
export function createManagedMemoryHistory(
	initialEntry: string | ManagedHistoryInitialEntry = "/",
): ManagedMemoryHistory {
	const initial =
		typeof initialEntry === "string" ? { value: initialEntry, state: undefined } : initialEntry;
	let entries: ManagedHistoryEntry[] = [createEntry(initial.value, initial.state)];
	let index = 0;
	let controller: ManagedHistoryController | undefined;
	const historyListeners = new Set<HistoryListener>();

	const notifyHistory = (entry: ManagedHistoryEntry) => {
		const value: LocationChange = { value: entry.value, state: entry.state };
		for (const listener of historyListeners) listener(value);
	};

	const commitTraversal = (nextIndex: number) => {
		const boundedIndex = Math.max(0, Math.min(nextIndex, entries.length - 1));
		if (boundedIndex === index) return;

		index = boundedIndex;
		const entry = entries[index]!;
		notifyHistory(entry);
	};

	const go = (delta: number) => {
		const nextIndex = Math.max(0, Math.min(index + delta, entries.length - 1));
		if (nextIndex === index) return;

		const mutation: Extract<ManagedHistoryMutation, { type: "traverse" }> = {
			type: "traverse",
			entry: entries[nextIndex]!,
			index: nextIndex,
			delta: nextIndex - index,
		};
		if (controller?.requestTraversal?.(mutation)) return;
		commitTraversal(nextIndex);
	};

	const solid = {
		get: () => entries[index]!.value,
		set: (change: LocationChange) => {
			const entry = createEntry(change.value, change.state);
			const replace = change.replace ?? false;
			const nextIndex = replace ? index : index + 1;
			const mutation: Extract<ManagedHistoryMutation, { type: "push" | "replace" }> = {
				type: replace ? "replace" : "push",
				entry,
				index: nextIndex,
				scroll: change.scroll ?? true,
			};

			controller?.beforeMutation?.(mutation);
			if (replace) {
				entries[index] = entry;
			} else {
				entries = [...entries.slice(0, index + 1), entry];
				index = nextIndex;
			}

			notifyHistory(entry);
			if (mutation.scroll) setTimeout(() => scrollToLocation(entry.value), 0);
		},
		go,
		listen: (listener: (value: string) => void) => {
			const historyListener = listener as HistoryListener;
			historyListeners.add(historyListener);
			return () => historyListeners.delete(historyListener);
		},
	} satisfies SolidMemoryHistory;

	return {
		solid,
		getSnapshot: () => ({ entries: [...entries], index }),
		canGoBack: () => index > 0,
		canGoForward: () => index < entries.length - 1,
		commitTraversal,
		setController: (nextController) => {
			controller = nextController;
		},
	};
}
