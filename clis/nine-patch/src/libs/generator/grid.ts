import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
import { getSliceFileName } from "./utils.ts";

export default async function generateGridComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	const drawableStyle = generateDrawableStyle(ninePatchInfo);

	const totalCells = stretchableX.length * stretchableY.length;

	const cellCssRules = stretchableY.flatMap((_, yIdx) =>
		stretchableX.map((_, xIdx) => {
			const nth = yIdx * stretchableX.length + xIdx + 1;
			return [
				`    & > div:nth-child(${nth}) {`,
				`      background: center / 100% 100% no-repeat url("./${getSliceFileName(xIdx, yIdx)}");`,
				`    }`,
			].join("\n");
		}),
	);

	const css = [
		`.root {`,
		`  position: relative;`,
		``,
		`  .background {`,
		`    position: absolute;`,
		`    inset: 0;`,
		`    display: grid;`,
		`    grid-template-columns: ${stretchableX.map(segmentToGridTrack).join(" ")};`,
		`    grid-template-rows: ${stretchableY.map(segmentToGridTrack).join(" ")};`,
		``,
		cellCssRules.join("\n\n"),
		`  }`,
		``,
		`  .inner {`,
		`    position: relative;`,
		`    ${drawableStyle}`,
		`  }`,
		`}`,
	].join("\n");

	const tsx = [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}(props: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={classes.root}>`,
		`      <div class={classes.background}>`,
		`        {Array.from({ length: ${totalCells} }).map((_, i) => (`,
		`          <div />`,
		`        ))}`,
		`      </div>`,
		`      <div class={classes.inner} {...props} />`,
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
