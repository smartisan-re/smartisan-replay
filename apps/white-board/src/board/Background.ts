import type { BoardBackground } from "./model";

export type PatternBackground = Exclude<BoardBackground, "white">;

const ANDROID_BASE_DENSITY_DPI = 160;
// Original TNT display density; Android converts these paper dp values before drawing the 3072 bitmap.
const ORIGINAL_DISPLAY_DENSITY_DPI = 240;
const ORIGINAL_DOCUMENT_PIXELS_PER_DP = ORIGINAL_DISPLAY_DENSITY_DPI / ANDROID_BASE_DENSITY_DPI;

interface BackgroundDrawingContext {
	fillStyle: string | CanvasGradient | CanvasPattern;
	lineCap: CanvasLineCap;
	lineJoin: CanvasLineJoin;
	strokeStyle: string | CanvasGradient | CanvasPattern;
	lineWidth: number;
	beginPath(): void;
	fillRect(x: number, y: number, width: number, height: number): void;
	lineTo(x: number, y: number): void;
	moveTo(x: number, y: number): void;
	restore(): void;
	save(): void;
	stroke(): void;
}

export const BACKGROUND_PATTERNS = {
	line: {
		spacingDp: 17,
		baseColor: "#ffffff",
		baseRgb: [255, 255, 255],
		markColor: "#f5f9ff",
		markRgb: [245, 249, 255],
		markSizeDp: 1,
	},
	dot: {
		spacingDp: 16,
		baseColor: "#ffffff",
		baseRgb: [255, 255, 255],
		markColor: "#e5efff",
		markRgb: [229, 239, 255],
		markSizeDp: 2,
	},
	note: {
		spacingDp: 36,
		baseColor: "#faf7ef",
		baseRgb: [250, 247, 239],
		markColor: "#eae4db",
		markRgb: [234, 228, 219],
		markSizeDp: 1,
	},
} as const;

export function backgroundPatternMetrics(background: PatternBackground) {
	const config = BACKGROUND_PATTERNS[background];
	return {
		...config,
		spacing: config.spacingDp * ORIGINAL_DOCUMENT_PIXELS_PER_DP,
		markSize: config.markSizeDp * ORIGINAL_DOCUMENT_PIXELS_PER_DP,
	};
}

export function drawBackground(
	context: BackgroundDrawingContext,
	background: BoardBackground,
	width: number,
	height: number,
) {
	context.save();
	if (background === "white") {
		context.fillStyle = "#ffffff";
		context.fillRect(0, 0, width, height);
		context.restore();
		return;
	}

	const config = backgroundPatternMetrics(background);
	context.fillStyle = config.baseColor;
	context.fillRect(0, 0, width, height);
	context.fillStyle = config.markColor;

	if (background === "dot") {
		const columnCount = Math.floor(width / config.spacing);
		const rowCount = Math.floor(height / config.spacing);
		for (let row = 0; row <= rowCount; row += 1) {
			const top = config.spacing / 2 + row * config.spacing;
			for (let column = 0; column <= columnCount; column += 1) {
				const left = config.spacing / 2 + column * config.spacing;
				context.fillRect(left, top, config.markSize, config.markSize);
			}
		}
		context.restore();
		return;
	}

	context.strokeStyle = config.markColor;
	context.lineWidth = config.markSize;
	context.lineCap = "butt";
	context.lineJoin = "miter";
	context.beginPath();
	const rowCount = Math.floor(height / config.spacing);
	for (let row = 1; row <= rowCount; row += 1) {
		const y = row * config.spacing;
		context.moveTo(0, y);
		context.lineTo(width, y);
	}
	context.stroke();
	if (background === "line") {
		context.beginPath();
		const columnCount = Math.floor(width / config.spacing);
		for (let column = 1; column <= columnCount; column += 1) {
			const x = column * config.spacing;
			context.moveTo(x, 0);
			context.lineTo(x, height);
		}
		context.stroke();
	}
	context.restore();
}
