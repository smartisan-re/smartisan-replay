import { describe, expect, it } from "vitest";
import type { LauncherApp, LauncherFolder } from "../domain/apps";
import {
	createLauncherSemanticSnapshot,
	type LauncherSemanticSnapshotInput,
} from "./launcherSemantic";

const calculator: LauncherApp = {
	id: "calculator",
	name: "计算器",
	iconUrl: "calculator.png",
};
const notes: LauncherApp = { id: "notes", name: "便签", iconUrl: "notes.png" };
const folder: LauncherFolder = {
	kind: "folder",
	id: "tools",
	name: "工具",
	children: [calculator, notes],
};

describe("launcher semantic snapshot", () => {
	it("preserves page slots, item kinds and accessible names without Pixi state", () => {
		const snapshot = createLauncherSemanticSnapshot({
			pages: [[calculator, undefined, folder, undefined]],
			pageIndex: 0,
			dock: [notes],
			interactionPhase: "idle",
			applicationObscured: false,
			visualAppNamesShown: false,
		});

		expect(snapshot.pages).toEqual([
			{
				pageIndex: 0,
				items: [
					{ id: "calculator", kind: "app", name: "计算器", slotIndex: 0 },
					{
						id: "tools",
						kind: "folder",
						name: "工具",
						slotIndex: 2,
						childCount: 2,
					},
				],
			},
		]);
		expect(snapshot.dock).toEqual([{ id: "notes", kind: "app", name: "便签", slotIndex: 0 }]);
		expect(snapshot.visualAppNamesShown).toBe(false);
		expect(snapshot.pages[0]?.items[0]?.name).toBe("计算器");
	});

	it("projects the active folder's runtime pages and transition phase", () => {
		const snapshot = createLauncherSemanticSnapshot({
			pages: [[folder]],
			pageIndex: 0,
			dock: [],
			folder: {
				folder,
				itemPages: [
					[calculator, undefined],
					[notes, undefined],
				],
				pageIndex: 1,
				phase: "closing",
			},
			interactionPhase: "folder-transition",
			applicationObscured: false,
			visualAppNamesShown: true,
		});

		expect(snapshot.folder).toEqual({
			id: "tools",
			name: "工具",
			phase: "closing",
			pageIndex: 1,
			pageCount: 2,
			pages: [
				{
					pageIndex: 0,
					items: [{ id: "calculator", kind: "app", name: "计算器", slotIndex: 0 }],
				},
				{
					pageIndex: 1,
					items: [{ id: "notes", kind: "app", name: "便签", slotIndex: 0 }],
				},
			],
		});
		expect(snapshot.busy).toBe(true);
	});

	it("retains page, item and Dock identities across interaction-only updates", () => {
		const input: LauncherSemanticSnapshotInput = {
			pages: [[calculator, undefined, folder]],
			pageIndex: 0,
			dock: [notes],
			folder: {
				folder,
				itemPages: [[calculator, notes]],
				pageIndex: 0,
				phase: "opening",
			},
			interactionPhase: "folder-transition",
			applicationObscured: false,
			visualAppNamesShown: true,
		};
		const opening = createLauncherSemanticSnapshot(input);
		const open = createLauncherSemanticSnapshot(
			{
				...input,
				folder: { ...input.folder!, phase: "open" },
				interactionPhase: "idle",
			},
			opening,
		);

		expect(open.pages).toBe(opening.pages);
		expect(open.pages[0]).toBe(opening.pages[0]);
		expect(open.pages[0]?.items[0]).toBe(opening.pages[0]?.items[0]);
		expect(open.dock).toBe(opening.dock);
		expect(open.folder?.pages).toBe(opening.folder?.pages);
		expect(open.folder?.phase).toBe("open");
	});

	it("marks the Launcher busy while an application owns the semantic surface", () => {
		const snapshot = createLauncherSemanticSnapshot({
			pages: [[calculator]],
			pageIndex: 0,
			dock: [],
			interactionPhase: "idle",
			applicationObscured: true,
			visualAppNamesShown: true,
		});

		expect(snapshot.applicationObscured).toBe(true);
		expect(snapshot.busy).toBe(true);
	});
});
