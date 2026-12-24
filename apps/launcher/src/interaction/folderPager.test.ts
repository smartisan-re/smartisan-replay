import { describe, expect, it } from "vitest";
import { FOLDER_PAGE_STRIDE } from "../layout/design";
import {
	beginFolderPageDrag,
	createFolderPager,
	createFolderPagerForPages,
	dragFolderPage,
	finishFolderPage,
	folderPageTarget,
	freezeFolderPageForTransition,
} from "./folderPager";

describe("folder pager", () => {
	it("derives pages from the fixed nine-item capacity", () => {
		expect(createFolderPager(3).pageCount).toBe(1);
		expect(createFolderPager(10).pageCount).toBe(2);
	});

	it("can represent sparse runtime layouts without recounting their items", () => {
		expect(createFolderPagerForPages(3).pageCount).toBe(3);
	});

	it("resists dragging beyond either edge", () => {
		const first = beginFolderPageDrag(createFolderPager(10), { x: 0, time: 0 });
		expect(dragFolderPage(first, { x: 100, time: 10 }).pageOffset).toBeCloseTo(83.179);
		const second = finishFolderPage(first, 1);
		const secondDrag = beginFolderPageDrag(second, { x: 0, time: 0 });
		expect(dragFolderPage(secondDrag, { x: -100, time: 10 }).pageOffset).toBeCloseTo(
			-FOLDER_PAGE_STRIDE - 83.179,
		);
	});

	it("does not backfill candidate movement when horizontal paging takes over", () => {
		const state = beginFolderPageDrag(createFolderPager(10), { x: 500, time: 0 });
		const candidate = dragFolderPage(state, { x: 480, time: 5 }, false);
		const paging = dragFolderPage(candidate, { x: 475, time: 10 });

		expect(candidate.pageOffset).toBe(0);
		expect(paging.pageOffset).toBe(-5);
		expect(paging.rawPageOffset).toBe(-5);
	});

	it("shares the original release policy without sharing desktop state", () => {
		const state = beginFolderPageDrag(createFolderPager(10), { x: 800, time: 0 });
		const beforeHalf = dragFolderPage(state, {
			x: 800 - FOLDER_PAGE_STRIDE * 0.49,
			time: 1000,
		});
		const afterHalf = dragFolderPage(state, {
			x: 800 - FOLDER_PAGE_STRIDE * 0.51,
			time: 1000,
		});
		expect(folderPageTarget(beforeHalf, { x: 800 - FOLDER_PAGE_STRIDE * 0.49, time: 1002 })).toBe(
			0,
		);
		expect(folderPageTarget(afterHalf, { x: 800 - FOLDER_PAGE_STRIDE * 0.51, time: 1002 })).toBe(1);
		expect(finishFolderPage(state, 1)).toMatchObject({
			pageIndex: 1,
			pageOffset: -FOLDER_PAGE_STRIDE,
		});
	});

	it("keeps a device profile's resolved stride inside the pager session", () => {
		const customStride = 720;
		const first = createFolderPagerForPages(2, customStride);
		const second = finishFolderPage(first, 1);

		expect(second).toMatchObject({
			pageStride: customStride,
			pageIndex: 1,
			pageOffset: -customStride,
			rawPageOffset: -customStride,
		});
	});

	it("adopts the nearest logical page when a settle is interrupted", () => {
		const state = { ...createFolderPager(10), pageOffset: -FOLDER_PAGE_STRIDE * 0.7 };
		expect(beginFolderPageDrag(state)).toMatchObject({
			pageIndex: 1,
			rawPageOffset: -FOLDER_PAGE_STRIDE * 0.7,
		});
	});

	it("freezes the visible page before the folder starts its close transition", () => {
		const state = { ...createFolderPager(12), pageOffset: -FOLDER_PAGE_STRIDE * 0.8 };
		expect(freezeFolderPageForTransition(state)).toMatchObject({
			pageIndex: 1,
			pageOffset: -FOLDER_PAGE_STRIDE,
			rawPageOffset: -FOLDER_PAGE_STRIDE,
		});
	});
});
