import { startReorderSession, updateReorderLocation, type ReorderSession } from "./reorderSession";
import { sameSlot, type PageLocation, type SlotLocation } from "./slots";

export type { PageLocation } from "./slots";

export interface DragVisualState {
	placeholder: PageLocation | undefined;
	showDraggedBrick: boolean;
	dockReplacement: number | undefined;
}

export interface DragSession extends ReorderSession<SlotLocation> {
	visual: DragVisualState;
}

export interface DragTargetPlan {
	session: DragSession;
	moveTo: SlotLocation | undefined;
}

export interface PendingDockSwap {
	target: Extract<SlotLocation, { kind: "dock" }>;
	displacedLanding: PageLocation;
}

const emptyVisual = (): DragVisualState => ({
	placeholder: undefined,
	showDraggedBrick: false,
	dockReplacement: undefined,
});

function visualForLocation(location: SlotLocation): DragVisualState {
	return location.kind === "page"
		? { placeholder: location, showDraggedBrick: true, dockReplacement: undefined }
		: emptyVisual();
}

export function startDragSession(location: SlotLocation): DragSession {
	return { ...startReorderSession(location), visual: visualForLocation(location) };
}

export function setDragSurface(session: DragSession, surface: "page" | "bottom"): DragSession {
	return {
		...session,
		visual: {
			...session.visual,
			showDraggedBrick: surface === "page",
			dockReplacement: undefined,
		},
	};
}

export function prepareDragLanding(session: DragSession): DragSession {
	return { ...session, visual: visualForLocation(session.location) };
}

export function updateDragLocation(session: DragSession, location: SlotLocation): DragSession {
	return { ...session, ...updateReorderLocation(session, location) };
}

export function planDragTarget(
	session: DragSession,
	target: SlotLocation | undefined,
	dockItemCount: number,
	dockCapacity: number,
): DragTargetPlan {
	if (!target) {
		return {
			session: setDragSurface(session, "page"),
			moveTo: undefined,
		};
	}
	if (sameSlot(session.location, target)) {
		return { session: { ...session, visual: visualForLocation(target) }, moveTo: undefined };
	}
	if (session.location.kind === "page" && target.kind === "dock" && dockItemCount >= dockCapacity) {
		return {
			session: {
				...session,
				visual: {
					placeholder: session.location,
					showDraggedBrick: false,
					dockReplacement: target.slotIndex,
				},
			},
			moveTo: undefined,
		};
	}
	return {
		session: { ...session, visual: visualForLocation(target) },
		moveTo: target,
	};
}

export function pendingDockSwap(session: DragSession): PendingDockSwap | undefined {
	const slotIndex = session.visual.dockReplacement;
	if (slotIndex === undefined || session.location.kind !== "page") return undefined;
	return {
		target: { kind: "dock", slotIndex },
		displacedLanding: session.location,
	};
}
