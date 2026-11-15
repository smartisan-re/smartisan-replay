// @vitest-environment happy-dom
import { createSignal } from "solid-js";
import { render } from "solid-js/web";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import { DEFAULT_DESKTOP_LAYOUT, fitDesignViewport } from "../layout/design";
import { createLauncherDomLayout, type LauncherSemanticProjection } from "./launcherDomLayout";
import {
	createLauncherSemanticSnapshot,
	type LauncherSemanticCommand,
	type LauncherSemanticSnapshot,
	type LauncherSemanticSnapshotInput,
} from "./launcherSemantic";
import { LauncherSemanticTree } from "./LauncherSemanticTree";

const calculator: LauncherApp = {
	id: "calculator",
	name: "计算器",
	iconUrl: "calculator.png",
};
const notes: LauncherApp = { id: "notes", name: "便签", iconUrl: "notes.png" };
const weather: LauncherApp = { id: "weather", name: "天气", iconUrl: "weather.png" };
const folderNotes: LauncherApp = {
	id: "folder-notes",
	name: "文件夹便签",
	iconUrl: "folder-notes.png",
};
const tools: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [weather, folderNotes],
};

const disposers: Array<() => void> = [];

afterEach(() => {
	for (const dispose of disposers.splice(0)) dispose();
	document.body.replaceChildren();
});

function baseInput(): LauncherSemanticSnapshotInput {
	return {
		pages: [[tools, calculator], [notes]],
		pageIndex: 0,
		dock: [],
		interactionPhase: "idle",
		applicationObscured: false,
		visualAppNamesShown: true,
	};
}

function folderInput(
	phase: "opening" | "open" | "returning" | "closing",
	desktopPageIndex = 0,
	folderPageIndex = 0,
	interactionPhase: LauncherSemanticSnapshotInput["interactionPhase"] = phase === "open"
		? "idle"
		: "folder-transition",
): LauncherSemanticSnapshotInput {
	return {
		...baseInput(),
		pageIndex: desktopPageIndex,
		folder: {
			folder: tools,
			itemPages: [[weather], [folderNotes]],
			pageIndex: folderPageIndex,
			phase,
		},
		interactionPhase,
	};
}

function projection(snapshot: Readonly<LauncherSemanticSnapshot>): LauncherSemanticProjection {
	return {
		snapshot,
		layout: createLauncherDomLayout(
			DEFAULT_DESKTOP_LAYOUT,
			snapshot.dock.length,
			fitDesignViewport(1080, 2340, DEFAULT_DESKTOP_LAYOUT.viewport),
		),
	};
}

function mountTree(
	initial: Readonly<LauncherSemanticSnapshot>,
	onCommand: (command: Readonly<LauncherSemanticCommand>) => boolean,
) {
	const host = document.createElement("div");
	document.body.append(host);
	const [current, setCurrent] = createSignal(projection(initial));
	disposers.push(
		render(
			() => (
				<LauncherSemanticTree projection={current()} debugVisible={false} onCommand={onCommand} />
			),
			host,
		),
	);
	return {
		host,
		setSnapshot: (snapshot: Readonly<LauncherSemanticSnapshot>) => setCurrent(projection(snapshot)),
	};
}

async function flushFocusWork() {
	await Promise.resolve();
	await Promise.resolve();
}

function press(target: EventTarget, key: string) {
	const event = new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true });
	target.dispatchEvent(event);
	return event;
}

describe("Launcher semantic keyboard lifecycle", () => {
	it("opens desktop and Dock applications with Enter or Space", async () => {
		const onCommand = vi.fn(() => true);
		const snapshot = createLauncherSemanticSnapshot({ ...baseInput(), dock: [weather] });
		const mounted = mountTree(snapshot, onCommand);
		await flushFocusWork();

		const desktopApp = mounted.host.querySelector<HTMLButtonElement>(
			'[data-launcher-pages] [data-launcher-item="calculator"]',
		)!;
		desktopApp.focus();
		const enter = press(desktopApp, "Enter");
		expect(enter.defaultPrevented).toBe(true);
		expect(desktopApp.getAttribute("aria-disabled")).toBeNull();
		expect(onCommand).toHaveBeenLastCalledWith({
			type: "open-app",
			scope: "desktop",
			appId: "calculator",
		});

		const dockApp = mounted.host.querySelector<HTMLButtonElement>(
			'nav[aria-label="常驻应用"] [data-launcher-item="weather"]',
		)!;
		dockApp.focus();
		const space = press(dockApp, " ");
		expect(space.defaultPrevented).toBe(true);
		expect(dockApp.getAttribute("aria-disabled")).toBeNull();
		expect(onCommand).toHaveBeenLastCalledWith({
			type: "open-app",
			scope: "dock",
			appId: "weather",
		});
	});

	it("opens an application from the current folder page", async () => {
		const onCommand = vi.fn(() => true);
		const snapshot = createLauncherSemanticSnapshot(folderInput("open"));
		const mounted = mountTree(snapshot, onCommand);
		await flushFocusWork();

		const folderApp = mounted.host.querySelector<HTMLButtonElement>(
			'[role="dialog"] [data-launcher-item="weather"]',
		)!;
		folderApp.focus();
		const enter = press(folderApp, "Enter");

		expect(enter.defaultPrevented).toBe(true);
		expect(folderApp.getAttribute("aria-disabled")).toBeNull();
		expect(onCommand).toHaveBeenCalledWith({
			type: "open-app",
			scope: "folder",
			folderId: "tools",
			appId: "weather",
		});
	});

	it("parks focus on the dialog shell during open/close transitions", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		let setSnapshot: (next: Readonly<LauncherSemanticSnapshot>) => void = () => undefined;
		const update = (input: LauncherSemanticSnapshotInput) => {
			snapshot = createLauncherSemanticSnapshot(input, snapshot);
			setSnapshot(snapshot);
		};
		const mounted = mountTree(snapshot, (command) => {
			if (command.type === "open-folder") {
				update({
					...baseInput(),
					folder: {
						folder: tools,
						itemPages: [[weather], [folderNotes]],
						pageIndex: 0,
						phase: "opening",
					},
					interactionPhase: "folder-transition",
				});
				return true;
			}
			if (command.type === "close-folder") {
				update({
					...baseInput(),
					folder: {
						folder: tools,
						itemPages: [[weather], [folderNotes]],
						pageIndex: 0,
						phase: "closing",
					},
					interactionPhase: "folder-transition",
				});
				return true;
			}
			return false;
		});
		setSnapshot = mounted.setSnapshot;
		await flushFocusWork();

		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		source.focus();
		press(source, "Enter");
		await flushFocusWork();

		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		const desktopSummary = mounted.host.querySelector<HTMLElement>(
			"[data-launcher-desktop-summary]",
		)!;
		expect(document.activeElement).toBe(dialog);
		expect(document.activeElement?.closest('[aria-hidden="true"]')).toBeNull();
		expect(desktopSummary.getAttribute("aria-hidden")).toBe("true");

		update({
			...baseInput(),
			folder: {
				folder: tools,
				itemPages: [[weather], [folderNotes]],
				pageIndex: 0,
				phase: "open",
			},
			interactionPhase: "idle",
		});
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe("weather");

		press(document, "Escape");
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);
		expect(document.activeElement?.closest('[aria-hidden="true"]')).toBeNull();

		update(baseInput());
		await flushFocusWork();
		expect(document.activeElement).toBe(source);
		expect(desktopSummary.getAttribute("aria-hidden")).toBeNull();
	});

	it("keeps pointer-driven and reversed folder transitions on the dialog shell", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		const mounted = mountTree(snapshot, () => false);
		await flushFocusWork();
		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		expect(mounted.host.contains(document.activeElement)).toBe(false);

		snapshot = createLauncherSemanticSnapshot(folderInput("opening"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("open"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("closing"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("opening"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("open"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("closing"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(baseInput(), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).not.toBe(source);
		expect(
			(document.activeElement as HTMLElement | null)?.closest("[data-launcher-item]"),
		).toBeNull();
	});

	it("does not restore item focus when Canvas closes a keyboard-opened folder", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		let setSnapshot: (next: Readonly<LauncherSemanticSnapshot>) => void = () => undefined;
		const mounted = mountTree(snapshot, (command) => {
			if (command.type !== "open-folder") return false;
			snapshot = createLauncherSemanticSnapshot(folderInput("opening"), snapshot);
			setSnapshot(snapshot);
			return true;
		});
		setSnapshot = mounted.setSnapshot;
		await flushFocusWork();

		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		source.focus();
		press(source, "Enter");
		await flushFocusWork();
		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("open"), snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe("weather");

		// The Canvas close path has no semantic close intent. It must park focus on
		// the shell for the modal transition, then let removal return focus to the
		// document instead of exposing a focus-visible outline on the source folder.
		snapshot = createLauncherSemanticSnapshot(folderInput("closing"), snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(baseInput(), snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).not.toBe(source);
		expect(
			(document.activeElement as HTMLElement | null)?.closest("[data-launcher-item]"),
		).toBeNull();
	});

	it("restores close focus on the current desktop page when the source page changed", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		let setSnapshot: (next: Readonly<LauncherSemanticSnapshot>) => void = () => undefined;
		const mounted = mountTree(snapshot, (command) => {
			if (command.type !== "close-folder") return false;
			snapshot = createLauncherSemanticSnapshot(folderInput("closing"), snapshot);
			setSnapshot(snapshot);
			return true;
		});
		setSnapshot = mounted.setSnapshot;
		await flushFocusWork();

		for (const phase of ["opening", "open"] as const) {
			snapshot = createLauncherSemanticSnapshot(folderInput(phase), snapshot);
			setSnapshot(snapshot);
			await flushFocusWork();
		}
		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		expect(document.activeElement).toBe(dialog);
		press(dialog, "Escape");
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("closing", 1), snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();

		snapshot = createLauncherSemanticSnapshot({ ...baseInput(), pageIndex: 1 }, snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();

		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe("notes");
		expect(document.activeElement?.closest('[aria-hidden="true"]')).toBeNull();
	});

	it("parks desktop keyboard focus during paging and restores the same slot after commit", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		let setSnapshot: (next: Readonly<LauncherSemanticSnapshot>) => void = () => undefined;
		const mounted = mountTree(snapshot, (command) => {
			if (command.type !== "move-page" || command.scope !== "desktop") return false;
			snapshot = createLauncherSemanticSnapshot(
				{ ...baseInput(), interactionPhase: "paging" },
				snapshot,
			);
			setSnapshot(snapshot);
			return true;
		});
		setSnapshot = mounted.setSnapshot;
		await flushFocusWork();

		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		const semanticRoot = mounted.host.querySelector<HTMLElement>("[data-launcher-semantic-tree]")!;
		source.focus();
		const event = press(source, "ArrowRight");
		await flushFocusWork();

		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(semanticRoot);
		expect(mounted.host.querySelector('[data-launcher-item="tools"]')).toBe(source);

		snapshot = createLauncherSemanticSnapshot(
			{ ...baseInput(), pageIndex: 1, interactionPhase: "idle" },
			snapshot,
		);
		setSnapshot(snapshot);
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe("notes");
	});

	it("migrates desktop focus for Canvas-driven paging", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		const mounted = mountTree(snapshot, () => false);
		await flushFocusWork();
		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		const semanticRoot = mounted.host.querySelector<HTMLElement>("[data-launcher-semantic-tree]")!;
		source.focus();

		snapshot = createLauncherSemanticSnapshot(
			{ ...baseInput(), interactionPhase: "paging" },
			snapshot,
		);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(semanticRoot);

		snapshot = createLauncherSemanticSnapshot(
			{ ...baseInput(), pageIndex: 1, interactionPhase: "idle" },
			snapshot,
		);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe("notes");
		expect(document.activeElement?.closest('[aria-hidden="true"]')).toBeNull();
	});

	it("parks folder keyboard focus inside the modal and restores the same slot", async () => {
		let snapshot = createLauncherSemanticSnapshot(folderInput("open"));
		let setSnapshot: (next: Readonly<LauncherSemanticSnapshot>) => void = () => undefined;
		const mounted = mountTree(snapshot, (command) => {
			if (command.type !== "move-page" || command.scope !== "folder") return false;
			snapshot = createLauncherSemanticSnapshot(folderInput("open", 0, 0, "paging"), snapshot);
			setSnapshot(snapshot);
			return true;
		});
		setSnapshot = mounted.setSnapshot;
		await flushFocusWork();

		const child = mounted.host.querySelector<HTMLButtonElement>(
			'[role="dialog"] [data-launcher-item="weather"]',
		)!;
		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		child.focus();
		const event = press(child, "ArrowRight");
		await flushFocusWork();
		expect(event.defaultPrevented).toBe(true);
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("open", 0, 1), snapshot);
		setSnapshot(snapshot);
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe(
			"folder-notes",
		);
		expect(document.activeElement?.closest('[aria-hidden="true"]')).toBeNull();
	});

	it("migrates folder focus for Canvas-driven paging", async () => {
		let snapshot = createLauncherSemanticSnapshot(folderInput("open"));
		const mounted = mountTree(snapshot, () => false);
		await flushFocusWork();
		const child = mounted.host.querySelector<HTMLButtonElement>(
			'[role="dialog"] [data-launcher-item="weather"]',
		)!;
		const dialog = mounted.host.querySelector<HTMLElement>('[role="dialog"]')!;
		child.focus();

		snapshot = createLauncherSemanticSnapshot(folderInput("open", 0, 0, "paging"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(dialog);

		snapshot = createLauncherSemanticSnapshot(folderInput("open", 0, 1), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect((document.activeElement as HTMLElement | null)?.dataset.launcherItem).toBe(
			"folder-notes",
		);
	});

	it("leaves the key event and focus untouched when the Scene rejects a command", async () => {
		const snapshot = createLauncherSemanticSnapshot(baseInput());
		const mounted = mountTree(snapshot, () => false);
		await flushFocusWork();
		const source = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		source.focus();

		const event = press(source, "ArrowRight");

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(source);
	});

	it("restores folder-item focus when the Scene rejects Escape", async () => {
		let snapshot = createLauncherSemanticSnapshot(baseInput());
		const mounted = mountTree(snapshot, () => false);
		await flushFocusWork();

		snapshot = createLauncherSemanticSnapshot(folderInput("opening"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		snapshot = createLauncherSemanticSnapshot(folderInput("open"), snapshot);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();

		const child = mounted.host.querySelector<HTMLButtonElement>(
			'[role="dialog"] [data-launcher-item="weather"]',
		)!;
		child.focus();
		const event = press(child, "Escape");
		await flushFocusWork();

		expect(event.defaultPrevented).toBe(false);
		expect(document.activeElement).toBe(child);

		// A rejected close must roll the whole focus transaction back. A later
		// projection update in the same stable phase must not reclaim the dialog shell.
		snapshot = createLauncherSemanticSnapshot(
			{ ...folderInput("open"), visualAppNamesShown: false },
			snapshot,
		);
		mounted.setSnapshot(snapshot);
		await flushFocusWork();
		expect(document.activeElement).toBe(child);
	});

	it("makes the Launcher tree inert while the application surface owns input", async () => {
		const onCommand = vi.fn(() => true);
		const snapshot = createLauncherSemanticSnapshot({
			...baseInput(),
			applicationObscured: true,
		});
		const mounted = mountTree(snapshot, onCommand);
		await flushFocusWork();

		const semanticRoot = mounted.host.querySelector<HTMLElement>("[data-launcher-semantic-tree]")!;
		const folder = mounted.host.querySelector<HTMLButtonElement>('[data-launcher-item="tools"]')!;
		expect(semanticRoot.getAttribute("aria-hidden")).toBe("true");
		expect(semanticRoot.hasAttribute("inert")).toBe(true);
		expect(semanticRoot.dataset.applicationObscured).toBe("true");

		folder.click();
		expect(onCommand).not.toHaveBeenCalled();
	});
});
