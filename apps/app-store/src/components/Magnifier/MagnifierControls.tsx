import { supportsScreenCapture } from "@sos/screen-capture";
import { batch, createEffect, onCleanup, onMount } from "solid-js";
import { type FolderApi, Pane } from "tweakpane";
import classes from "./index.module.scss";
import { useMagnifierContext } from "./MagnifierRoot.tsx";
import type { SvgMagnifierOptics } from "./parameters.ts";

export function MagnifierControls() {
	const root = useMagnifierContext();
	const supported = supportsScreenCapture();
	let element!: HTMLDivElement;
	onMount(() => {
		const values = {
			...root.parameters,
			webgpu: { ...root.parameters.webgpu },
			svg: { ...root.parameters.svg },
		};
		const pane = new Pane({ container: element, title: "放大镜" });
		pane.addBinding(values, "backend", {
			label: "方案",
			options: supported ? { "liquid-dom": "webgpu", SVG: "svg" } : { SVG: "svg" },
		});
		const start = pane.addButton({ title: "开始" }).on("click", () => root.open());
		const stop = pane.addButton({ title: "结束" }).on("click", () => root.setEnabled(false));
		createEffect(() => {
			start.disabled = root.enabled();
			stop.disabled = !root.enabled();
		});
		pane.addBinding(values, "magnification", { label: "倍率", min: 1, step: 0.1 });
		pane.addBinding(values, "size", { label: "尺寸 (dp)", min: 1, step: 1 });
		const optics = pane.addFolder({ title: "折射" });
		addOpticsBindings(optics, values.webgpu);
		optics.addBinding(values.webgpu, "surfaceProfile", {
			label: "表面轮廓",
			options: { convex: "convex", concave: "concave", lip: "lip" },
		});
		const svgOptics = pane.addFolder({ title: "折射" });
		addOpticsBindings(svgOptics, values.svg);
		createEffect(() => {
			optics.hidden = root.parameters.backend !== "webgpu";
			svgOptics.hidden = root.parameters.backend !== "svg";
		});
		pane.on("change", () =>
			batch(() => {
				root.setParameters("backend", values.backend);
				root.setParameters("magnification", values.magnification);
				root.setParameters("size", values.size);
				root.setParameters("webgpu", values.webgpu);
				root.setParameters("svg", values.svg);
			}),
		);
		onCleanup(() => pane.dispose());
	});
	return <div ref={element} class={classes.controls} />;
}

function addOpticsBindings(folder: FolderApi, optics: SvgMagnifierOptics) {
	folder.addBinding(optics, "blur", { label: "模糊 (px)", min: 0 });
	folder.addBinding(optics, "bezelWidth", { label: "边缘宽度 (px)", min: 0 });
	folder.addBinding(optics, "thickness", { label: "厚度 (px)", min: 0 });
	folder.addBinding(optics, "ior", { label: "折射率", min: 1, step: 0.01 });
	folder.addBinding(optics, "displacementFactor", { label: "位移强度", min: 0 });
	folder.addBinding(optics, "displacementBlur", { label: "位移模糊 (px)", min: 0 });
	folder.addBinding(optics, "dispersion", { label: "色散", min: 0 });
}
