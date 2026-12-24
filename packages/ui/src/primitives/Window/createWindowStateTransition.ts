import { createEffect, createSignal, on, onCleanup, type Accessor } from "solid-js";
import type {
	WindowPlacement,
	WindowPresentation,
	WindowVisibility,
} from "./WindowRootContext.tsx";

export type WindowTransitionAxis = "placement" | "visibility" | "presentation";

export interface WindowStateSnapshot {
	placement: WindowPlacement;
	visibility: WindowVisibility;
	presentation: WindowPresentation;
}

interface WindowStateTransition {
	transitioningAxes: Accessor<ReadonlySet<WindowTransitionAxis>>;
	renderedState: Accessor<WindowStateSnapshot>;
}

interface CreateWindowStateTransitionOptions {
	state: Accessor<WindowStateSnapshot>;
	anchor: Accessor<HTMLElement | undefined>;
	onPlacementChangeComplete: Accessor<((placement: WindowPlacement) => void) | undefined>;
	onVisibilityChangeComplete: Accessor<((visibility: WindowVisibility) => void) | undefined>;
	onPresentationChangeComplete: Accessor<((presentation: WindowPresentation) => void) | undefined>;
}

function getRunningTransitions(element: HTMLElement): Animation[] {
	if (typeof element.getAnimations !== "function") return [];

	return element
		.getAnimations()
		.filter(
			(animation) =>
				"transitionProperty" in animation &&
				animation.playState !== "finished" &&
				animation.playState !== "idle",
		);
}

/** Stages state geometry and observes CSS transitions without defining their styling. */
export function createWindowStateTransition(
	options: CreateWindowStateTransitionOptions,
): WindowStateTransition {
	const [transitioningAxes, setTransitioningAxes] = createSignal<Set<WindowTransitionAxis>>(
		new Set(),
	);
	const [renderedState, setRenderedState] = createSignal(options.state());
	let generation = 0;
	let frame: number | undefined;
	let frameWindow: Window | undefined;

	const cancelFrame = () => {
		if (frame === undefined) return;
		frameWindow?.cancelAnimationFrame(frame);
		frame = undefined;
		frameWindow = undefined;
	};

	const complete = (currentGeneration: number) => {
		if (currentGeneration !== generation) return;
		const axes = transitioningAxes();
		const state = options.state();
		setTransitioningAxes(new Set<WindowTransitionAxis>());
		if (axes.has("placement")) options.onPlacementChangeComplete()?.(state.placement);
		if (axes.has("visibility")) options.onVisibilityChangeComplete()?.(state.visibility);
		if (axes.has("presentation")) {
			options.onPresentationChangeComplete()?.(state.presentation);
		}
	};

	const waitForCurrentTransitions = (element: HTMLElement, currentGeneration: number) => {
		if (currentGeneration !== generation) return;
		const transitions = getRunningTransitions(element);
		if (transitions.length === 0) {
			complete(currentGeneration);
			return;
		}

		void Promise.all(
			transitions.map((transition) => transition.finished.catch(() => undefined)),
		).then(() => waitForCurrentTransitions(element, currentGeneration));
	};

	const startTransition = (state: WindowStateSnapshot, currentGeneration: number) => {
		cancelFrame();
		const element = options.anchor();
		if (!element || typeof element.getAnimations !== "function") {
			setRenderedState(state);
			complete(currentGeneration);
			return;
		}

		const ownerWindow = element.ownerDocument.defaultView;
		if (!ownerWindow) {
			setRenderedState(state);
			complete(currentGeneration);
			return;
		}

		frameWindow = ownerWindow;
		frame = ownerWindow.requestAnimationFrame(() => {
			if (currentGeneration !== generation) return;

			// Commit the lifecycle attributes while the old geometry is still present.
			// Reading the transition style establishes that CSS state before the target
			// geometry is applied, so browsers consistently create a CSS transition.
			void ownerWindow.getComputedStyle(element).transitionProperty;
			setRenderedState(state);

			frame = ownerWindow.requestAnimationFrame(() => {
				frame = undefined;
				frameWindow = undefined;
				waitForCurrentTransitions(element, currentGeneration);
			});
		});
	};

	createEffect(
		on(options.state, (state, previousState) => {
			if (!previousState) return;
			const changedAxes = new Set<WindowTransitionAxis>();
			if (state.placement !== previousState.placement) changedAxes.add("placement");
			if (state.visibility !== previousState.visibility) changedAxes.add("visibility");
			if (state.presentation !== previousState.presentation) changedAxes.add("presentation");
			if (changedAxes.size === 0) return;

			const nextAxes = new Set(transitioningAxes());
			for (const axis of changedAxes) nextAxes.add(axis);
			setTransitioningAxes(nextAxes);
			startTransition(state, ++generation);
		}),
	);

	onCleanup(() => {
		generation += 1;
		cancelFrame();
	});

	return { transitioningAxes, renderedState };
}
