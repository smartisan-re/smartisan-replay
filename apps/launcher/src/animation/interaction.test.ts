import { describe, expect, it } from "vitest";
import { perspectiveScaleAtZ } from "../layout/spatial";
import {
	ORIGINAL_INTERACTION,
	beginDragBackdropCrossfade,
	beginFolderTransition,
	folderChildDetailsAlpha,
	folderTransitionDurationMs,
	pagingDepthScales,
	pressedContentTintMultiplier,
	sampleDragBackdropCrossfade,
	samplePageDotSlide,
	sampleFolderTransition,
	sampleFolderTransitionRun,
} from "./interaction";

describe("original interaction timing", () => {
	it("keeps pointer settling distinct from drag-edge page animation", () => {
		expect(ORIGINAL_INTERACTION.pagerSettleDurationMs).toBe(300);
		expect(ORIGINAL_INTERACTION.dotSlideDurationMs).toBe(400);
		expect(ORIGINAL_INTERACTION.edgePageTransitionDurationMs).toBe(400);
	});

	it("keeps DOT_SLIDE moving after the page settle has reached its endpoint", () => {
		const run = { fromOffset: -270, toOffset: -1080 };
		const atPageSettleEnd = samplePageDotSlide(run, 300);
		expect(atPageSettleEnd.complete).toBe(false);
		expect(atPageSettleEnd.offset).toBeGreaterThan(run.toOffset);
		expect(samplePageDotSlide(run, 400)).toEqual({ offset: run.toOffset, complete: true });
	});

	it("delays transparent content tint by the original 50 ms event", () => {
		expect(pressedContentTintMultiplier(49, 0.7)).toBe(1);
		expect(pressedContentTintMultiplier(50, 0.7)).toBe(0.7);
	});

	it("crossfades the reconstructed live drag backdrop without endpoint jumps", () => {
		const entering = beginDragBackdropCrossfade(0, 1);
		expect(entering.durationMs).toBe(100);
		expect(sampleDragBackdropCrossfade(entering, 0)).toEqual({ blend: 0, complete: false });
		const midpoint = sampleDragBackdropCrossfade(entering, 50);
		expect(midpoint.blend).toBeGreaterThan(0);
		expect(midpoint.blend).toBeLessThan(1);
		expect(sampleDragBackdropCrossfade(entering, 100)).toEqual({ blend: 1, complete: true });

		const reversing = beginDragBackdropCrossfade(midpoint.blend, 0);
		expect(reversing.durationMs).toBeCloseTo(midpoint.blend * 100);
		expect(sampleDragBackdropCrossfade(reversing, 0).blend).toBe(midpoint.blend);
		expect(sampleDragBackdropCrossfade(reversing, reversing.durationMs)).toEqual({
			blend: 0,
			complete: true,
		});
	});

	it("sinks the moving page dot for every effect but scales pages only for value 0", () => {
		expect(pagingDepthScales("original-horizontal-sink", true)).toEqual({
			dot: 0.9,
			page: 0.99,
		});
		expect(pagingDepthScales("none", true)).toEqual({ dot: 0.9, page: 1 });
		expect(pagingDepthScales("none", false)).toEqual({ dot: 1, page: 1 });
	});

	it("separates dragged-Cell presentation from the Dock target Y lift", () => {
		expect(ORIGINAL_INTERACTION.dragLiftZ).toBe(60);
		expect(
			perspectiveScaleAtZ(ORIGINAL_INTERACTION.dragLiftZ) *
				ORIGINAL_INTERACTION.dragPresentationScale,
		).toBeGreaterThan(1.09);
		expect(ORIGINAL_INTERACTION.dockTargetLiftY).toBe(-105);
	});

	it("hands every folder page back to full visibility after opening", () => {
		expect(folderChildDetailsAlpha("opening", false, 0.8)).toBe(0);
		expect(folderChildDetailsAlpha("opening", true, 0.8)).toBe(0.8);
		expect(folderChildDetailsAlpha("open", false, 0)).toBe(1);
		expect(folderChildDetailsAlpha("returning", false, 0)).toBe(1);
	});

	it("keeps the folder title hidden for the original 100 ms delay", () => {
		expect(sampleFolderTransition(99, true).titleAlpha).toBe(0);
		expect(sampleFolderTransition(175, true).titleAlpha).toBeGreaterThan(0);
		expect(sampleFolderTransition(349, true).titleAlpha).toBeLessThan(1);
		expect(sampleFolderTransition(350, true).titleAlpha).toBe(1);
		expect(folderTransitionDurationMs(true)).toBe(350);
	});

	it("samples independent bookcase, preview, child, and backdrop tracks", () => {
		const start = sampleFolderTransition(0, true);
		expect(start).toMatchObject({
			backdropAlpha: 0,
			bookcaseAlpha: 0,
			bookcaseProgress: 0,
			childDetailsAlpha: 0,
			coverAlpha: 0,
			previewAlpha: 1,
			previewProgress: 0,
		});
		expect(sampleFolderTransition(150, true).previewAlpha).toBe(0);
		const faded = sampleFolderTransition(ORIGINAL_INTERACTION.folderFadeDurationMs, true);
		expect(faded.backdropAlpha).toBe(1);
		expect(faded.bookcaseProgress).toBeLessThan(1);

		const complete = sampleFolderTransition(ORIGINAL_INTERACTION.folderMoveDurationMs, true);
		expect(complete).toMatchObject({
			backdropAlpha: 1,
			bookcaseAlpha: 1,
			bookcaseProgress: 1,
			childDetailsAlpha: 1,
			coverAlpha: 1,
			previewAlpha: 0,
		});
	});

	it("delays the closing preview fade and hides the front cover immediately", () => {
		expect(sampleFolderTransition(0, false)).toMatchObject({
			bookcaseProgress: 1,
			coverAlpha: 0,
			previewAlpha: 0,
		});
		expect(sampleFolderTransition(49, false).previewAlpha).toBe(0);
		expect(sampleFolderTransition(51, false).previewAlpha).toBeGreaterThan(0);
		const handoff = sampleFolderTransition(100, false);
		expect(handoff.childDetailsAlpha).toBeGreaterThan(0);
		expect(handoff.previewAlpha).toBeGreaterThan(0);
		expect(sampleFolderTransition(300, false)).toMatchObject({
			backdropAlpha: 0,
			bookcaseAlpha: 0,
			bookcaseProgress: 0,
			childDetailsAlpha: 0,
			previewAlpha: 1,
		});
		expect(folderTransitionDurationMs(false)).toBe(300);
	});

	it("reverses an opening transition from its current visual state", () => {
		const opening = beginFolderTransition(sampleFolderTransition(0, true), "opening");
		const interrupted = sampleFolderTransitionRun(opening, 120);
		const closing = beginFolderTransition(interrupted, "closing");

		expect(sampleFolderTransitionRun(closing, 0)).toEqual(interrupted);
		expect(closing.durationMs).toBeGreaterThan(0);
		expect(closing.durationMs).toBeLessThan(folderTransitionDurationMs(false));
		expect(sampleFolderTransitionRun(closing, closing.durationMs)).toEqual(
			sampleFolderTransition(folderTransitionDurationMs(false), false),
		);
	});

	it("reopens a closing transition without jumping back to an endpoint", () => {
		const opened = sampleFolderTransition(folderTransitionDurationMs(true), true);
		const closing = beginFolderTransition(opened, "closing");
		const interrupted = sampleFolderTransitionRun(closing, 100);
		const reopening = beginFolderTransition(interrupted, "opening");

		expect(sampleFolderTransitionRun(reopening, 0)).toEqual(interrupted);
		expect(reopening.durationMs).toBeGreaterThan(0);
		expect(reopening.durationMs).toBeLessThan(folderTransitionDurationMs(true));
		expect(sampleFolderTransitionRun(reopening, reopening.durationMs)).toEqual(opened);
	});
});
