import { type Accessor, createEffect, onCleanup, useContext } from "solid-js";
import { ScreenCaptureContext, type ScreenCaptureFrame } from "./createScreenCapture.ts";

/** Subscribes to the nearest application's capture for this Solid owner's lifetime. */
export function useScreenCapture(options: useScreenCapture.Options = {}): useScreenCapture.Result {
	const context = useContext(ScreenCaptureContext);
	if (!context) throw new Error("useScreenCapture must be used within ScreenCaptureRoot");
	const enabled = () => options.enabled?.() ?? true;
	createEffect(() => {
		if (!context.supported || !enabled()) return;
		onCleanup(context.subscribe(() => options.scale?.() ?? 1));
	});
	return {
		supported: context.supported,
		frame: () => (enabled() ? context.frame() : undefined),
	};
}

export namespace useScreenCapture {
	export interface Options {
		enabled?: Accessor<boolean>;
		/** Positive sampling multiplier relative to the display's device-pixel size. */
		scale?: Accessor<number>;
	}
	export type Frame = ScreenCaptureFrame;
	export interface Result {
		supported: boolean;
		frame: Accessor<Frame | undefined>;
	}
}
