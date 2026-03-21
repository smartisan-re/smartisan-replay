import { parseNinePatchImage, type StretchableSegment } from "./parser.ts";
import { sliceNinePatchImage } from "./slicer.ts";
import type { NinePatchConfig } from "./types.ts";

export async function generateNinePatchComponent(
	buffer: Buffer<ArrayBufferLike>,
	name: string,
	options?: NinePatchConfig,
) {
	const { stretchableX, stretchableY } = await parseNinePatchImage(buffer, options);
	const slices = await sliceNinePatchImage(buffer, options);

	const totalCells = stretchableX.length * stretchableY.length;

	const cellCssRules = stretchableY.flatMap((_, yIdx) =>
		stretchableX.map((_, xIdx) => {
			const nth = yIdx * stretchableX.length + xIdx + 1;
			return [
				`  & > div:nth-child(${nth}) {`,
				`    background-image: url("./${getSliceFileName(xIdx, yIdx)}");`,
				`    background-size: 100% 100%;`,
				`  }`,
			].join("\n");
		}),
	);

	const css = [
		`.root {`,
		`  display: grid;`,
		`  grid-template-columns: ${stretchableX.map(segmentToGridTrack).join(" ")};`,
		`  grid-template-rows: ${stretchableY.map(segmentToGridTrack).join(" ")};`,
		``,
		cellCssRules.join("\n\n"),
		`}`,
		``,
	].join("\n");

	const tsx = [
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}() {`,
		`  return (`,
		`    <div class={classes.root}>`,
		`      {Array.from({ length: ${totalCells} }).map((_, i) => (`,
		`        <div key={i} />`,
		`      ))}`,
		`    </div>`,
		`  );`,
		`}`,
		``,
	].join("\n");

	return { css, tsx, slices };
}

function segmentToGridTrack(seg: StretchableSegment): string {
	const size = seg.end - seg.start;
	return seg.stretchable ? `${size}fr` : `${size}px`;
}

function getSliceFileName(xIndex: number, yIndex: number): string {
	return `row${yIndex + 1}_col${xIndex + 1}.png`;
}
