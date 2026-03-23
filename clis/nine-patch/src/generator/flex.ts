import type { ParseNinePatchImageResult, StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
import { getSliceFileName } from "./utils.ts";

export default async function generateFlexComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	let flexibleStretchableAxis: StretchableSegment[] | undefined;
	let flexibleAxis: "row" | "col" | undefined;
	if (stretchableX.length > 1 && stretchableY.length === 1) {
		flexibleAxis = "row";
		flexibleStretchableAxis = stretchableX;
	} else if (stretchableX.length === 1 && stretchableY.length > 1) {
		flexibleAxis = "col";
		flexibleStretchableAxis = stretchableY;
	} else {
		throw Error("");
	}

	const drawableStyle = generateDrawableStyle(ninePatchInfo);

	const cellsCount = flexibleStretchableAxis.length;

	const css = [
		`.root {`,
		`  position: relative;`,
		``,
		`  .background {`,
		`    position: absolute;`,
		`    inset: 0;`,
		`    display: flex;`,
		`    flex-direction: flex-${flexibleAxis}`,
		``,
		...flexibleStretchableAxis.flatMap((segment, index) => [
			`    & > div:nth-child(${index + 1}) {`,
			`      flex: ${segment.stretchable ? `${segment.end - segment.start} 1` : "0 0"} ${segment.end - segment.start}px;`,
			`      background: center / 100% 100% no-repeat url("./${getSliceFileName(index, 0)}");`,
			`    }`,
		]),
		`  }`,
		``,
		`  .inner {`,
		`    position: relative;`,
		`    ${drawableStyle}`,
		`  }`,
		``,
	].join("\n");

	const tsx = [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}(props: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={classes.root}>`,
		`      <div class={classes.background}>`,
		`        {Array.from({ length: ${cellsCount} }).map((_, i) => (`,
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
