import { describe, expect, it } from "vitest";
import {
	parseUnlockDefinition,
	rgbTint,
	sampleUnlockFrame,
	unlockDurationMs,
	unlockModulationTint,
} from "./unlock";

function track(tag: string, index = 0, animcount = 1) {
	return `<${tag} index="${index}" animcount="${animcount}" init_alpha="0" init_scale="1" delay_frame="0"><pass duration="1" interpolator="LINEAR" target_alpha="0" target_scale="1" /></${tag}>`;
}

function specialTracks(dock = track("dock", 888)) {
	return `${track("batchshadow", 555)}${track("statusbar", 666)}${track("navigationbar", 777)}${dock}${track("background", 999)}`;
}

function definition(cells: string, specials = specialTracks()) {
	return `<UnlockAnimation totalDuration="1" totalFame="100">${cells}${specials}</UnlockAnimation>`;
}

function cellTracks(count: number) {
	return Array.from({ length: count }, (_, index) => track("cell", index)).join("");
}

describe("unlock animation", () => {
	it("uses the original per-cell initial scale", () => {
		const frame = sampleUnlockFrame(9, 0);
		expect(frame.cells[0]).toEqual({ alpha: 0.72, scale: 0.88, phase: "active" });
		expect(frame.cells[7]).toEqual({ alpha: 0.6, scale: 0.91, phase: "active" });
	});

	it("keeps the four original mode durations and stronger MODE_20 bottom-row start", () => {
		expect(unlockDurationMs(9)).toBe(1230);
		for (const mode of [12, 16, 20] as const) expect(unlockDurationMs(mode)).toBe(1320);
		expect(sampleUnlockFrame(20, 0).cells[16]).toMatchObject({ alpha: 0.53, scale: 0.78 });
	});

	it("samples every scene track and settles them together", () => {
		for (const mode of [9, 12, 16, 20] as const) {
			const initial = sampleUnlockFrame(mode, 0);
			expect(initial.statusBar).toEqual({ alpha: 0.7, scale: 0.86, phase: "delay" });
			expect(initial.navigationBar).toEqual({ alpha: 0.7, scale: 0.86, phase: "delay" });
			expect(initial.dock).toEqual({ alpha: 0.7, scale: 0.86, phase: "delay" });
			const settled = sampleUnlockFrame(mode, unlockDurationMs(mode));
			expect(settled.complete).toBe(true);
			for (let index = 0; index < mode; index++) {
				expect(settled.cells[index]).toEqual({
					alpha: 0,
					scale: 1,
					phase: "complete",
				});
			}
			expect(settled.dock).toEqual({ alpha: 0, scale: 1, phase: "complete" });
		}
	});

	it("keeps theme modulation during delay and switches to XML scalar color on start", () => {
		const initialRgb = [0.7, 0.76, 0.84] as const;
		const waiting = sampleUnlockFrame(16, 0).dock;
		expect(unlockModulationTint(waiting, initialRgb)).toBe(rgbTint([0.21, 0.228, 0.252]));
		const active = sampleUnlockFrame(16, 50).dock;
		expect(active.phase).toBe("active");
		expect(unlockModulationTint(active, initialRgb)).not.toBe(rgbTint(initialRgb));
	});

	it("rejects missing, duplicate, and out-of-range cell indices", () => {
		expect(() => parseUnlockDefinition(9, definition(track("cell", 0)))).toThrow(
			"missing cell index 1",
		);
		expect(() =>
			parseUnlockDefinition(9, definition(`${track("cell", 0)}${track("cell", 0)}`)),
		).toThrow("duplicate cell index 0");
		expect(() => parseUnlockDefinition(9, definition(track("cell", 9)))).toThrow(
			"out-of-range cell index 9",
		);
	});

	it("rejects tracks whose animcount disagrees with their pass list", () => {
		expect(() => parseUnlockDefinition(9, definition(track("cell", 0, 2)))).toThrow(
			"declares 2 passes but contains 1",
		);
	});

	it("rejects an incomplete scene timeline", () => {
		expect(() =>
			parseUnlockDefinition(
				9,
				definition(cellTracks(9), specialTracks().replace(track("statusbar", 666), "")),
			),
		).toThrow("Missing unlock statusbar track");
	});
});
