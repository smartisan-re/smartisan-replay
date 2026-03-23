import type { StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import getSliceFileName from "./utils.ts";

export default async function generateGridComponent(
	stretchableX: StretchableSegment[],
	stretchableY: StretchableSegment[],
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
	const totalCells = stretchableX.length * stretchableY.length;

	const cellCssRules = stretchableY.flatMap((_, yIdx) =>
		stretchableX.map((_, xIdx) => {
			const nth = yIdx * stretchableX.length + xIdx + 1;
			return [
				`  & > div:nth-child(${nth}) {`,
				`    background-image: center / 100% 100% no-repeat url("./${getSliceFileName(xIdx, yIdx)}");`,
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
		`        <div />`,
		`      ))}`,
		`    </div>`,
		`  );`,
		`}`,
		``,
	].join("\n");

	const slices = await sliceNinePatchImage(buffer);

	return { css, tsx, slices };
}

function segmentToGridTrack(seg: StretchableSegment): string {
	const size = seg.end - seg.start;
	return seg.stretchable ? `${size}fr` : `${size}px`;
}
