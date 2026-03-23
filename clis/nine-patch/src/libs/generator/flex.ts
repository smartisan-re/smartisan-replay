import type { StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import getSliceFileName from "./utils.ts";

export default async function generateFlexComponent(
	stretchableX: StretchableSegment[],
	stretchableY: StretchableSegment[],
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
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

	const cellsCount = flexibleStretchableAxis.length;

	const css = [
		`.root {`,
		`  display: flex;`,
		`  flex-direction: flex-${flexibleAxis}`,
		``,
		...flexibleStretchableAxis.flatMap((segment, index) => [
			`  & > div:nth-child(${index + 1}) {`,
			`    flex: ${segment.stretchable ? `${segment.end - segment.start} 1` : "0 0"} ${segment.end - segment.start}px;`,
			`    background-image: center / 100% 100% no-repeat url("./${getSliceFileName(index, 0)}");`,
			`  }`,
		]),
		`}`,
		``,
	].join("\n");

	const tsx = [
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}() {`,
		`  return (`,
		`    <div class={classes.root}>`,
		`      {Array.from({ length: ${cellsCount} }).map((_, i) => (`,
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
