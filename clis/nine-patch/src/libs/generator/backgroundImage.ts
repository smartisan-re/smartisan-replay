import type { StretchableSegment } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import getSliceFileName from "./utils.ts";

export default async function generateBackgroundImageComponent(
	stretchableX: StretchableSegment[],
	stretchableY: StretchableSegment[],
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
	if (!stretchableX[0] || !stretchableY[0]) throw Error("");

	const css = [
		`.root {`,
		`  background: center / 100% 100% no-repeat url("${getSliceFileName(0, 0)}")`,
		`}`,
		``,
	].join("\n");

	const tsx = [
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}() {`,
		`  return (`,
		`    <div class={classes.root} />`,
		`  );`,
		`}`,
		``,
	].join("\n");

	const slices = await sliceNinePatchImage(buffer, { cropOnly: true });

	return { css, tsx, slices };
}
