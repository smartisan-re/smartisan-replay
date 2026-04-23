import { cloneDeep, head, last, range } from "es-toolkit";
import sharp from "sharp";
import type { NinePatchConfig } from "./types.ts";

export const AreaMarkLinePixelType = Object.freeze({
	MARKED: "MARKED" as const,
	UNMARKED: "UNMARKED" as const,
});

export type AreaMarkLinePixelType =
	(typeof AreaMarkLinePixelType)[keyof typeof AreaMarkLinePixelType];

export type StretchableSegment = {
	start: number;
	end: number;
	stretchable: boolean;
};

export type DrawableSegment = {
	start: number;
	end: number;
	drawable: boolean;
};

export interface ParseNinePatchImageResult {
	width: number;
	height: number;
	stretchableX: StretchableSegment[];
	stretchableY: StretchableSegment[];
	drawableX: DrawableSegment[];
	drawableY: DrawableSegment[];
	purposeResolution: number;
}

export async function parseNinePatchImage(
	buffer: Buffer<ArrayBufferLike>,
	options?: NinePatchConfig,
): Promise<ParseNinePatchImageResult> {
	const { data, info } = await sharp(buffer)
		.raw()
		.ensureAlpha()
		.toBuffer({ resolveWithObject: true });

	const { width: originWidth, height: originHeight } = info;

	const width = originWidth - 2;
	const height = originHeight - 2;

	const getPixelType = (x: number, y: number): AreaMarkLinePixelType => {
		const pixelAlphaValue = data[(y * originWidth + x) * 4 + 3];
		if (pixelAlphaValue === undefined) throw Error("Pixel is not defined.");
		else if (pixelAlphaValue === 0) return AreaMarkLinePixelType.UNMARKED;
		else if (pixelAlphaValue === 255) return AreaMarkLinePixelType.MARKED;
		else throw Error("Pixel is not valid.");
	};

	const extractPixelRow = (y: number) => range(1, originWidth - 1).map((x) => getPixelType(x, y));

	const extractPixelCol = (x: number) => range(1, originHeight - 1).map((y) => getPixelType(x, y));

	return {
		width,
		height,
		stretchableX: applyStretchableAreaIgnoreOptions(
			parseAreaLine(extractPixelRow(0), "stretchable"),
			options?.["stretchable.x"],
		),
		stretchableY: applyStretchableAreaIgnoreOptions(
			parseAreaLine(extractPixelCol(0), "stretchable"),
			options?.["stretchable.y"],
		),
		drawableX: parseAreaLine(extractPixelRow(originHeight - 1), "drawable"),
		drawableY: parseAreaLine(extractPixelCol(originWidth - 1), "drawable"),
		purposeResolution: options?.purposeResolution ?? 160,
	};
}

function mergeAdjacentSegments(segments: StretchableSegment[]): StretchableSegment[] {
	return segments.reduce<StretchableSegment[]>((acc, seg) => {
		const prev = last(acc);
		if (prev && prev.stretchable === seg.stretchable) {
			prev.end = seg.end;
		} else {
			acc.push({ ...seg });
		}
		return acc;
	}, []);
}

function applyStretchableAreaIgnoreOptions(
	segments: StretchableSegment[],
	options?: NinePatchConfig["stretchable.x" | "stretchable.y"],
): StretchableSegment[] {
	if (!options || segments.length === 0) return segments;
	const result = cloneDeep(segments);

	if (options.ignore) {
		const lastSegment = last(result)!;
		return [{ start: 0, end: lastSegment.end, stretchable: false }];
	} else {
		if (options.ignoreLeadingOnePixelArea) {
			const f = head(result)!;
			if (f.stretchable && f.start + 1 === f.end) f.stretchable = false;
		}

		if (options.ignoreTrailingOnePixelArea) {
			const l = last(result)!;
			if (l.stretchable && l.start + 1 === l.end) l.stretchable = false;
		}

		return mergeAdjacentSegments(result);
	}
}

type Segment<K extends string> = { start: number; end: number } & Record<K, boolean>;

function parseAreaLine<K extends string>(pixels: AreaMarkLinePixelType[], key: K): Segment<K>[] {
	return pixels.reduce<Segment<K>[]>((acc, pixel, i) => {
		const marked = pixel === AreaMarkLinePixelType.MARKED;
		const prev = last(acc);
		if (prev && prev[key] === marked) {
			prev.end = i + 1;
		} else {
			acc.push({ start: i, end: i + 1, [key]: marked } as Segment<K>);
		}
		return acc;
	}, []);
}
