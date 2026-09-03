import markerMaskUrl from "../resources/brush_mark.png?url";
import pencilMiniMaskUrl from "../resources/pencil_brush_mini.png?url";
import pencilMaskUrl from "../resources/pencil_brush_normal.png?url";

export type BrushMask = "marker" | "pencil" | "pencilMini";

function loadImage(url: string) {
	return new Promise<HTMLImageElement>((resolve, reject) => {
		const image = new Image();
		image.addEventListener("load", () => resolve(image), { once: true });
		image.addEventListener("error", () => reject(new Error(`Unable to load ${url}`)), {
			once: true,
		});
		image.src = url;
	});
}

async function loadAlphaMask(url: string) {
	const image = await loadImage(url);
	const source = document.createElement("canvas");
	source.width = image.naturalWidth;
	source.height = image.naturalHeight;
	const sourceContext = source.getContext("2d", { willReadFrequently: true });
	if (!sourceContext) throw new Error("Canvas 2D is unavailable");
	sourceContext.drawImage(image, 0, 0);

	// Android loads these grayscale PNGs as ALPHA_8. Rebuild that alpha channel
	// explicitly because browsers otherwise treat the black background as opaque.
	const pixels = sourceContext.getImageData(0, 0, source.width, source.height);
	for (let offset = 0; offset < pixels.data.length; offset += 4) {
		const luminance = pixels.data[offset] ?? 0;
		const sourceAlpha = pixels.data[offset + 3] ?? 255;
		pixels.data[offset] = 255;
		pixels.data[offset + 1] = 255;
		pixels.data[offset + 2] = 255;
		pixels.data[offset + 3] = Math.round((luminance * sourceAlpha) / 255);
	}
	sourceContext.putImageData(pixels, 0, 0);
	return source;
}

export class BrushAssets {
	readonly #masks = new Map<BrushMask, HTMLCanvasElement>();
	readonly #tinted = new Map<string, HTMLCanvasElement>();

	async load() {
		const [marker, pencil, pencilMini] = await Promise.all([
			loadAlphaMask(markerMaskUrl),
			loadAlphaMask(pencilMaskUrl),
			loadAlphaMask(pencilMiniMaskUrl),
		]);
		this.#masks.set("marker", marker);
		this.#masks.set("pencil", pencil);
		this.#masks.set("pencilMini", pencilMini);
	}

	get(mask: BrushMask, color: string) {
		const key = `${mask}:${color}`;
		const cached = this.#tinted.get(key);
		if (cached) return cached;

		const source = this.#masks.get(mask);
		if (!source) throw new Error(`Brush mask "${mask}" is unavailable`);
		const tinted = document.createElement("canvas");
		tinted.width = source.width;
		tinted.height = source.height;
		const context = tinted.getContext("2d");
		if (!context) throw new Error("Canvas 2D is unavailable");
		context.drawImage(source, 0, 0);
		context.globalCompositeOperation = "source-in";
		context.fillStyle = color;
		context.fillRect(0, 0, tinted.width, tinted.height);
		this.#tinted.set(key, tinted);
		return tinted;
	}
}
