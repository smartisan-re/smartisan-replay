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
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}(props: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={classes.root} {...props} />`,
		`  );`,
		`}`,
		``,
	].join("\n");

	const slices = await sliceNinePatchImage(buffer, { cropOnly: true });

	return { css, tsx, slices };
}
