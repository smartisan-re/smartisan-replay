import { createEffect, createSignal, on, onCleanup, type Accessor } from "solid-js";

export type OpenTransitionStatus = "starting" | "ending" | undefined;

export interface CreateOpenTransitionOptions {
	open: Accessor<boolean>;
	anchor: Accessor<HTMLElement | undefined>;
	onOpenChangeComplete?: Accessor<((open: boolean) => void) | undefined>;
}

export interface OpenTransitionState {
	present: Accessor<boolean>;
	status: Accessor<OpenTransitionStatus>;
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

/**
 * Coordinates enter and exit transitions around one lifecycle anchor.
 *
 * The anchor's CSS transitions determine when a state change is complete. Other
 * parts may mirror `status` for styling, but do not delay the lifecycle.
 */
export function createOpenTransition(options: CreateOpenTransitionOptions): OpenTransitionState {
	const [present, setPresent] = createSignal(options.open());
	const [status, setStatus] = createSignal<OpenTransitionStatus>();
	let generation = 0;
	let frame: number | undefined;
	let frameWindow: Window | undefined;

	const cancelFrame = () => {
		if (frame === undefined) return;
		frameWindow?.cancelAnimationFrame(frame);
		frame = undefined;
		frameWindow = undefined;
	};

	const requestFrame = (callback: () => void) => {
		const ownerWindow =
			options.anchor()?.ownerDocument.defaultView ??
			(typeof window === "undefined" ? undefined : window);
		if (!ownerWindow) {
			queueMicrotask(callback);
			return;
		}

		frameWindow = ownerWindow;
		frame = ownerWindow.requestAnimationFrame(() => {
			frame = undefined;
			frameWindow = undefined;
			callback();
		});
	};

	const complete = (targetOpen: boolean, currentGeneration: number) => {
		if (currentGeneration !== generation || options.open() !== targetOpen) return;

		if (!targetOpen) {
			setPresent(false);
			setStatus(undefined);
		}
		options.onOpenChangeComplete?.()?.(targetOpen);
	};

	const waitForCurrentTransitions = (
		element: HTMLElement,
		targetOpen: boolean,
		currentGeneration: number,
	) => {
		if (currentGeneration !== generation || options.open() !== targetOpen) return;

		const transitions = getRunningTransitions(element);
		if (transitions.length === 0) {
			complete(targetOpen, currentGeneration);
			return;
		}

		void Promise.all(
			transitions.map((transition) => transition.finished.catch(() => undefined)),
		).then(() => waitForCurrentTransitions(element, targetOpen, currentGeneration));
	};

	const waitForCompletion = (targetOpen: boolean, currentGeneration: number) => {
		const element = options.anchor();
		if (!element) {
			complete(targetOpen, currentGeneration);
			return;
		}

		if (typeof element.getAnimations !== "function") {
			complete(targetOpen, currentGeneration);
			return;
		}

		requestFrame(() => {
			waitForCurrentTransitions(element, targetOpen, currentGeneration);
		});
	};

	createEffect(
		on(options.open, (open, previousOpen) => {
			cancelFrame();
			const currentGeneration = ++generation;

			if (previousOpen === undefined) {
				if (open) waitForCompletion(true, currentGeneration);
				return;
			}

			if (open) {
				if (!present()) {
					setPresent(true);
					setStatus("starting");

					requestFrame(() => {
						if (currentGeneration !== generation || !options.open()) return;
						setStatus(undefined);
						waitForCompletion(true, currentGeneration);
					});
					return;
				}

				// Reversing an in-progress exit should continue from its current visual
				// position instead of jumping back to the entry starting style.
				setStatus(undefined);
				waitForCompletion(true, currentGeneration);
				return;
			}

			if (!present()) return;
			setStatus("ending");
			waitForCompletion(false, currentGeneration);
		}),
	);

	onCleanup(() => {
		generation += 1;
		cancelFrame();
	});

	return { present, status };
}
