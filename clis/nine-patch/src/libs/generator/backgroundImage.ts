import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import generateDrawableStyle from "./drawable.ts";
import { getSliceFileName } from "./utils.ts";

export default async function generateBackgroundImageComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	if (!stretchableX[0] || !stretchableY[0]) throw Error("");

	const drawableStyle = generateDrawableStyle(ninePatchInfo);

	const css = [
		`.root {`,
		`  ${drawableStyle}`,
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
