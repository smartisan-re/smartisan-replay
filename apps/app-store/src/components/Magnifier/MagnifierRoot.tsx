import { supportsScreenCapture } from "@sos/screen-capture";
import { batch, createContext, createSignal, type JSX, useContext } from "solid-js";
import { createStore } from "solid-js/store";
import { createMagnifierParameters } from "./parameters.ts";

export type MagnifierPointerStart = Pick<PointerEvent, "pointerId" | "clientX" | "clientY">;

function createMagnifierState() {
	const [enabled, setEnabled] = createSignal(false);
	const [openingRect, setOpeningRect] = createSignal<DOMRect>();
	const [parameters, setParameters] = createStore(
		createMagnifierParameters(supportsScreenCapture() ? "webgpu" : "svg"),
	);
	let openingInteraction: { pointer?: MagnifierPointerStart } | undefined;
	function open(reference?: HTMLElement, pointer?: MagnifierPointerStart) {
		if (enabled()) return;
		openingInteraction = reference
			? {
					pointer: pointer && {
						pointerId: pointer.pointerId,
						clientX: pointer.clientX,
						clientY: pointer.clientY,
					},
				}
			: undefined;
		batch(() => {
			setOpeningRect(reference?.getBoundingClientRect());
			setEnabled(true);
		});
	}
	function takeOpeningInteraction() {
		const interaction = openingInteraction;
		openingInteraction = undefined;
		return interaction;
	}
	return {
		enabled,
		setEnabled,
		openingRect,
		open,
		takeOpeningInteraction,
		parameters,
		setParameters,
	};
}

const MagnifierContext = createContext<ReturnType<typeof createMagnifierState>>();

export function useMagnifierContext() {
	return useContext(MagnifierContext)!;
}

export function MagnifierRoot(props: { children: JSX.Element }) {
	return (
		<MagnifierContext.Provider value={createMagnifierState()}>
			{props.children}
		</MagnifierContext.Provider>
	);
}
