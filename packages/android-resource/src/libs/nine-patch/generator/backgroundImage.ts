import type { ParseNinePatchImageResult } from "../parser.ts";
import { sliceNinePatchImage } from "../slicer.ts";
import type { NinePatchCssFragments } from "../types.ts";
import generateDrawableStyle from "./drawable.ts";
import { getSliceFileName } from "./utils.ts";

export default async function generateBackgroundImageComponent(
	ninePatchInfo: ParseNinePatchImageResult,
	name: string,
	buffer: Buffer<ArrayBufferLike>,
	sliceUrlPrefix = "",
) {
	const { stretchableX, stretchableY } = ninePatchInfo;

	if (!stretchableX[0] || !stretchableY[0]) throw Error("");
	const sliceUrl = `./${sliceUrlPrefix}${getSliceFileName(0, 0)}`;

	const layoutStyles = generateDrawableStyle(ninePatchInfo);

	const imageStyles = `background: center / 100% 100% no-repeat url("${sliceUrl}");`;

	const allStyles = `${layoutStyles}\n${imageStyles}`;

	const css = [`.root {`, `  ${allStyles}`, `}`, ``].join("\n");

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

	const cssFragments: NinePatchCssFragments = {
		type: "single",
		root: {
			allStyles,
			imageStyles,
			layoutStyles,
		},
	};

	return { css, tsx, slices, cssFragments };
}
