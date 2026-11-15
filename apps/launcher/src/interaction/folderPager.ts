import { FOLDER_PAGE_STRIDE } from "../layout/design";
import {
	advanceOriginalPager,
	appendPagerSample,
	originalHorizontalVelocity,
	resolveOriginalTargetPage,
	type PagerPointerSample,
} from "./pagerPolicy";

export const FOLDER_PAGE_CAPACITY = 9;

export interface FolderPagerState {
	pageStride: number;
	pageCount: number;
	pageIndex: number;
	pageOffset: number;
	rawPageOffset: number;
	pointerSamples: PagerPointerSample[];
}

export function createFolderPagerForPages(
	pageCount: number,
	pageStride: number = FOLDER_PAGE_STRIDE,
): FolderPagerState {
	if (!Number.isFinite(pageStride) || pageStride <= 0) {
		throw new RangeError("Folder page stride must be positive");
	}
	return {
		pageStride,
		pageCount: Math.max(1, pageCount),
		pageIndex: 0,
		pageOffset: 0,
		rawPageOffset: 0,
		pointerSamples: [],
	};
}

export function createFolderPager(
	itemCount: number,
	pageStride: number = FOLDER_PAGE_STRIDE,
): FolderPagerState {
	return createFolderPagerForPages(Math.ceil(itemCount / FOLDER_PAGE_CAPACITY), pageStride);
}

export function beginFolderPageDrag(
	state: FolderPagerState,
	pointerSample?: PagerPointerSample,
): FolderPagerState {
	const pageIndex = Math.max(
		0,
		Math.min(state.pageCount - 1, Math.round(-state.pageOffset / state.pageStride)),
	);
	return {
		...state,
		pageIndex,
		rawPageOffset: state.pageOffset,
		pointerSamples: pointerSample ? [pointerSample] : [],
	};
}

export function sampleFolderPagePointer(
	state: FolderPagerState,
	pointerSample: PagerPointerSample,
): FolderPagerState {
	return {
		...state,
		pointerSamples: appendPagerSample(state.pointerSamples, pointerSample),
	};
}

export function dragFolderPage(
	state: FolderPagerState,
	pointerSample: PagerPointerSample,
	dragging = true,
): FolderPagerState {
	const motion = advanceOriginalPager(
		state.rawPageOffset,
		state.pointerSamples,
		pointerSample,
		dragging,
		state.pageCount,
		state.pageStride,
	);
	return {
		...state,
		pageOffset: motion.pageOffset,
		rawPageOffset: motion.rawOffset,
		pointerSamples: motion.pointerSamples,
	};
}

export function folderPageTarget(
	state: FolderPagerState,
	releaseSample?: PagerPointerSample,
	cancelled = false,
) {
	const pointerSamples = releaseSample
		? appendPagerSample(state.pointerSamples, releaseSample)
		: state.pointerSamples;
	return resolveOriginalTargetPage(
		state.pageOffset,
		originalHorizontalVelocity(pointerSamples),
		state.pageCount,
		state.pageStride,
		1,
		cancelled,
	);
}

export function finishFolderPage(state: FolderPagerState, pageIndex: number): FolderPagerState {
	const nextIndex = Math.max(0, Math.min(state.pageCount - 1, pageIndex));
	const pageOffset = -nextIndex * state.pageStride;
	return {
		...state,
		pageIndex: nextIndex,
		pageOffset,
		rawPageOffset: pageOffset,
		pointerSamples: [],
	};
}

export function freezeFolderPageForTransition(state: FolderPagerState): FolderPagerState {
	const nearest = beginFolderPageDrag(state);
	return finishFolderPage(nearest, nearest.pageIndex);
}
