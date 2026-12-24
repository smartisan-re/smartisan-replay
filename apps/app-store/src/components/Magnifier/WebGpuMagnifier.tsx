import { useScreenCapture } from "@sos/screen-capture";
import {
	type Accessor,
	createEffect,
	createSignal,
	type JSX,
	onCleanup,
	onMount,
	Show,
} from "solid-js";
import { createMagnifierRenderer, type MagnifierLens } from "./createMagnifierRenderer.ts";
import classes from "./index.module.scss";
import type { MagnifierOptics } from "./parameters.ts";

interface WebGpuMagnifierProps {
	lens: Omit<MagnifierLens, "dpr">;
	optics: MagnifierOptics;
	style: JSX.CSSProperties;
}

export function WebGpuMagnifier(props: WebGpuMagnifierProps) {
	const capture = useScreenCapture({ scale: () => props.lens.magnification });
	return <Show when={capture.frame()}>{(frame) => <Canvas {...props} frame={frame} />}</Show>;
}

function Canvas(props: WebGpuMagnifierProps & { frame: Accessor<useScreenCapture.Frame> }) {
	let canvas!: HTMLCanvasElement;
	const [dpr, setDpr] = createSignal(0);
	onMount(() => {
		const renderer = createMagnifierRenderer(canvas, props.frame());
		const observer = new ResizeObserver(([entry]) => {
			setDpr(entry!.devicePixelContentBoxSize[0]!.inlineSize / entry!.contentRect.width);
		});
		observer.observe(canvas, { box: "device-pixel-content-box" });
		createEffect(() => {
			if (dpr() > 0) renderer.render(props.frame(), { ...props.lens, dpr: dpr() }, props.optics);
		});
		onCleanup(() => {
			observer.disconnect();
			renderer.destroy();
		});
	});
	return <canvas ref={canvas} class={classes.webGpuLens} style={props.style} aria-hidden="true" />;
}
