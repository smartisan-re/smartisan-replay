import type { Accessor } from "solid-js";
import type { OpenTransitionStatus } from "./createOpenTransition.ts";

export interface OpenTransitionStateAccessors {
	open: Accessor<boolean>;
	present: Accessor<boolean>;
	status: Accessor<OpenTransitionStatus>;
}

/** Maps open-transition state to the attributes shared by visual overlay parts. */
export function getOpenTransitionStateProps(state: OpenTransitionStateAccessors) {
	return {
		get hidden() {
			return !state.present();
		},
		get ["data-open"]() {
			return state.open() ? "" : undefined;
		},
		get ["data-closed"]() {
			return state.open() ? undefined : "";
		},
		get ["data-starting-style"]() {
			return state.status() === "starting" ? "" : undefined;
		},
		get ["data-ending-style"]() {
			return state.status() === "ending" ? "" : undefined;
		},
	};
}
