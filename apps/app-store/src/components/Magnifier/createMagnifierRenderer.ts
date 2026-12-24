import { Container, Glass, Scene, WebGpuGlassCore } from "@liquid-dom/core";
import type { useScreenCapture } from "@sos/screen-capture";
import type { MagnifierOptics } from "./parameters.ts";

// Padding in magnified CSS pixels, chosen for the current optical parameters.
const SAMPLING_PADDING = 24;

// Used to extract the padded backdrop and then the final lens from the optical result.
const CROP_SHADER = /* wgsl */ `
@group(0) @binding(0) var source: texture_2d<f32>;
@group(0) @binding(1) var sourceSampler: sampler;
@group(0) @binding(2) var<uniform> crop: vec4f;

struct VertexOutput {
	@builtin(position) position: vec4f,
	@location(0) uv: vec2f,
}

@vertex fn vertex(@builtin(vertex_index) index: u32) -> VertexOutput {
	let corners = array<vec2f, 3>(vec2f(0, 0), vec2f(2, 0), vec2f(0, 2));
	let uv = corners[index];
	var output: VertexOutput;
	output.position = vec4f(uv * vec2f(2, -2) + vec2f(-1, 1), 0, 1);
	output.uv = uv;
	return output;
}

@fragment fn fragment(input: VertexOutput) -> @location(0) vec4f {
	return textureSample(source, sourceSampler, crop.xy + input.uv * crop.zw);
}
`;

export interface MagnifierLens {
	x: number;
	y: number;
	diameter: number;
	dpr: number;
	magnification: number;
}

export function createMagnifierRenderer(canvas: HTMLCanvasElement, frame: useScreenCapture.Frame) {
	const { device, format } = frame;
	const context = canvas.getContext("webgpu")!;
	context.configure({ device, format, alphaMode: "premultiplied" });
	const core = new WebGpuGlassCore({ device, format });
	const scene = new Scene();
	const container = scene.add(
		new Container({
			specularStrength: 0,
			oppositeSpecularStrength: 0,
			tint: { r: 0, g: 0, b: 0, a: 0 },
		}),
	);
	const glass = container.add(new Glass({ cornerSmoothing: 0 }));
	const shader = device.createShaderModule({ code: CROP_SHADER });
	const pipeline = device.createRenderPipeline({
		layout: "auto",
		vertex: { module: shader, entryPoint: "vertex" },
		fragment: { module: shader, entryPoint: "fragment", targets: [{ format }] },
		primitive: { topology: "triangle-list" },
	});
	const sampler = device.createSampler({ magFilter: "linear", minFilter: "linear" });
	const uniforms = device.createBuffer({
		size: 16,
		usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST,
	});
	let targets: { backdrop: GPUTexture; composite: GPUTexture } | undefined;

	function render(frame: useScreenCapture.Frame, lens: MagnifierLens, optics: MagnifierOptics) {
		Object.assign(container, optics);
		const pixels = Math.ceil(lens.diameter * lens.dpr);
		const extent = lens.diameter + SAMPLING_PADDING * 2;
		const targetPixels = Math.ceil(extent * lens.dpr);
		if (!targets || targets.backdrop.width !== targetPixels) {
			targets?.backdrop.destroy();
			targets?.composite.destroy();
			const descriptor: GPUTextureDescriptor = {
				size: [targetPixels, targetPixels],
				format,
				usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING,
			};
			targets = {
				backdrop: device.createTexture(descriptor),
				composite: device.createTexture(descriptor),
			};
		}
		if (canvas.width !== pixels || canvas.height !== pixels) {
			canvas.width = pixels;
			canvas.height = pixels;
		}
		const sampleSize = extent / lens.magnification;
		cropTexture(frame.texture, targets.backdrop, [
			(lens.x + (lens.diameter - sampleSize) / 2) / frame.cssWidth,
			(lens.y + (lens.diameter - sampleSize) / 2) / frame.cssHeight,
			sampleSize / frame.cssWidth,
			sampleSize / frame.cssHeight,
		]);
		glass.x = SAMPLING_PADDING;
		glass.y = SAMPLING_PADDING;
		glass.width = lens.diameter;
		glass.height = lens.diameter;
		glass.cornerRadius = lens.diameter / 2;
		core.render({
			scene,
			width: targetPixels,
			height: targetPixels,
			dpr: targetPixels / extent,
			backdropTexture: targets.backdrop,
			outputTexture: targets.composite,
		});
		cropTexture(targets.composite, context.getCurrentTexture(), [
			SAMPLING_PADDING / extent,
			SAMPLING_PADDING / extent,
			lens.diameter / extent,
			lens.diameter / extent,
		]);
	}

	function cropTexture(
		source: GPUTexture,
		target: GPUTexture,
		region: [number, number, number, number],
	) {
		device.queue.writeBuffer(uniforms, 0, new Float32Array(region));
		const encoder = device.createCommandEncoder();
		const pass = encoder.beginRenderPass({
			colorAttachments: [{ view: target.createView(), loadOp: "clear", storeOp: "store" }],
		});
		pass.setPipeline(pipeline);
		pass.setBindGroup(
			0,
			device.createBindGroup({
				layout: pipeline.getBindGroupLayout(0),
				entries: [
					{ binding: 0, resource: source.createView() },
					{ binding: 1, resource: sampler },
					{ binding: 2, resource: { buffer: uniforms } },
				],
			}),
		);
		pass.draw(3);
		pass.end();
		device.queue.submit([encoder.finish()]);
	}

	return {
		render,
		destroy() {
			core.destroy();
			targets?.backdrop.destroy();
			targets?.composite.destroy();
			uniforms.destroy();
			context.unconfigure();
		},
	};
}
