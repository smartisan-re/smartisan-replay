import {
	type Accessor,
	createContext,
	createEffect,
	createMemo,
	createResource,
	createSignal,
	onCleanup,
} from "solid-js";

export interface ScreenCaptureSize {
	cssWidth: number;
	cssHeight: number;
	width: number;
	height: number;
}

export interface ScreenCaptureFrame extends ScreenCaptureSize {
	device: GPUDevice;
	texture: GPUTexture;
	format: "rgba8unorm";
	/** Texture pixels per CSS pixel, including device density and requested scale. */
	scaleX: number;
	scaleY: number;
	timestamp: number;
}

interface ScreenCaptureContextValue {
	supported: boolean;
	frame: Accessor<ScreenCaptureFrame | undefined>;
	subscribe(scale: Accessor<number>): () => void;
}

export const ScreenCaptureContext = createContext<ScreenCaptureContextValue>();

/** One application owns one device and one shared, demand-driven texture. */
export function createScreenCapture(supported: boolean) {
	const [requests, setRequests] = createSignal<readonly { scale: Accessor<number> }[]>([]);
	const scale = createMemo(() => Math.max(0, ...requests().map((request) => request.scale())));
	const [deviceRequested, setDeviceRequested] = createSignal(false);
	const [frame, setFrame] = createSignal<ScreenCaptureFrame>();
	let ownedDevice: GPUDevice | undefined;
	let texture: GPUTexture | undefined;
	let disposed = false;
	const [device] = createResource(deviceRequested, async () => {
		const adapter = await navigator.gpu.requestAdapter();
		if (!adapter) throw new Error("No WebGPU adapter is available for screen capture");
		ownedDevice = await adapter.requestDevice();
		if (disposed) ownedDevice.destroy();
		return ownedDevice;
	});
	const active = createMemo(() => requests().length > 0 && device() !== undefined);

	createEffect(() => {
		if (requests().length > 0) return;
		setFrame(undefined);
		texture?.destroy();
		texture = undefined;
	});
	onCleanup(() => {
		disposed = true;
		texture?.destroy();
		ownedDevice?.destroy();
	});

	const context: ScreenCaptureContextValue = {
		supported,
		frame,
		subscribe: (scale) => {
			const request = { scale };
			setRequests((requests) => [...requests, request]);
			setDeviceRequested(true);
			return () => setRequests((requests) => requests.filter((item) => item !== request));
		},
	};

	function paint(source: HTMLElement, size: ScreenCaptureSize, timestamp: number): void {
		const currentDevice = device()!;
		const currentScale = scale();
		const width = Math.ceil(size.width * currentScale);
		const height = Math.ceil(size.height * currentScale);
		if (!texture || texture.width !== width || texture.height !== height) {
			texture?.destroy();
			texture = currentDevice.createTexture({
				label: "Application screen capture",
				size: [width, height],
				format: "rgba8unorm",
				usage:
					GPUTextureUsage.TEXTURE_BINDING |
					GPUTextureUsage.COPY_DST |
					GPUTextureUsage.COPY_SRC |
					GPUTextureUsage.RENDER_ATTACHMENT,
			});
		}
		currentDevice.queue.drawElementImageToTexture(
			{ source, sourceX: 0, sourceY: 0, sourceWidth: size.cssWidth, sourceHeight: size.cssHeight },
			{ texture, size: [width, height], premultipliedAlpha: true },
		);
		setFrame({
			device: currentDevice,
			texture,
			format: "rgba8unorm",
			cssWidth: size.cssWidth,
			cssHeight: size.cssHeight,
			width,
			height,
			scaleX: width / size.cssWidth,
			scaleY: height / size.cssHeight,
			timestamp,
		});
	}

	return { context, active, scale, paint };
}
