import { createEffect, onCleanup, type Accessor } from "solid-js";

interface ScrollLockEntry {
	count: number;
	overflow: string;
}

const scrollLocks = new WeakMap<HTMLElement, ScrollLockEntry>();

function lockScroll(target: HTMLElement): () => void {
	let entry = scrollLocks.get(target);
	if (!entry) {
		entry = {
			count: 0,
			overflow: target.style.overflow,
		};
		scrollLocks.set(target, entry);
		target.style.overflow = "hidden";
	}
	entry.count += 1;

	return () => {
		entry.count -= 1;
		if (entry.count > 0) return;
		target.style.overflow = entry.overflow;
		scrollLocks.delete(target);
	};
}

export interface CreateScrollLockOptions {
	active: Accessor<boolean>;
	target: Accessor<HTMLElement | undefined>;
}

/** Locks one reactive scroll container while an overlay is modal. */
export function createScrollLock(options: CreateScrollLockOptions): void {
	createEffect(() => {
		if (!options.active()) return;
		const target = options.target();
		if (!target) return;
		onCleanup(lockScroll(target));
	});
}
