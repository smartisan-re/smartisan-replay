import { mergeRefs } from "@solid-primitives/refs";
import clsx from "clsx";
import { createEffect, type JSX, onCleanup, onMount, splitProps, untrack } from "solid-js";
import {
	createScreenCapture,
	ScreenCaptureContext,
	type ScreenCaptureSize,
} from "./createScreenCapture.ts";
import classes from "./index.module.scss";
import { supportsScreenCapture } from "./utils.ts";

/** Moves one persistent application root into Canvas only while capture is active. */
export function ScreenCaptureRoot(props: ScreenCaptureRoot.Props): JSX.Element {
	const [local, others] = splitProps(props, ["children", "ref", "class", "canvasProps"]);
	const supported = supportsScreenCapture();
	let source!: HTMLDivElement;
	const capture = createScreenCapture(supported);

	onMount(() => {
		if (!supported) return;
		const parent = source.parentNode!;
		createEffect(() => {
			if (!capture.active()) return;
			const canvas = untrack(() => (
				<canvas {...local.canvasProps} {...{ content: "drawable" }} />
			)) as HTMLCanvasElement;
			parent.insertBefore(canvas, source);
			source.setAttribute("drawable", "");
			canvas.moveBefore(source, null);
			const context = canvas.getContext("2d")!;
			let size: ScreenCaptureSize | undefined;
			const paint = (event: Event) => {
				if (!size || size.width === 0 || size.height === 0) return;
				if (canvas.width !== size.width) canvas.width = size.width;
				if (canvas.height !== size.height) canvas.height = size.height;
				context.clearRect(0, 0, canvas.width, canvas.height);
				context.drawElementImage(source, 0, 0, canvas.width, canvas.height);
				capture.paint(source, size, event.timeStamp);
			};
			const observer = new ResizeObserver(([entry]) => {
				const pixels = entry!.devicePixelContentBoxSize[0]!;
				if (!size) {
					// Initialize the canvas backing before its first paint event.
					canvas.width = pixels.inlineSize;
					canvas.height = pixels.blockSize;
					context.clearRect(0, 0, canvas.width, canvas.height);
				}
				size = {
					cssWidth: entry!.contentRect.width,
					cssHeight: entry!.contentRect.height,
					width: pixels.inlineSize,
					height: pixels.blockSize,
				};
				canvas.requestPaint();
			});
			canvas.addEventListener("paint", paint);
			observer.observe(canvas, { box: "device-pixel-content-box" });
			createEffect(() => {
				capture.scale();
				canvas.requestPaint();
			});
			onCleanup(() => {
				observer.disconnect();
				canvas.removeEventListener("paint", paint);
				canvas.clearElementGeometry(source);
				parent.moveBefore(source, canvas);
				source.removeAttribute("drawable");
				canvas.remove();
			});
		});
	});

	return (
		<ScreenCaptureContext.Provider value={capture.context}>
			<div
				{...others}
				ref={mergeRefs((element) => {
					source = element;
				}, local.ref)}
				class={clsx(classes.source, local.class)}
				data-screen-capture-root=""
			>
				{local.children}
			</div>
		</ScreenCaptureContext.Provider>
	);
}

export namespace ScreenCaptureRoot {
	export interface Props extends JSX.HTMLAttributes<HTMLDivElement> {
		canvasProps?: Omit<
			JSX.CanvasHTMLAttributes<HTMLCanvasElement>,
			"children" | "hidden" | "width" | "height"
		>;
	}
}
