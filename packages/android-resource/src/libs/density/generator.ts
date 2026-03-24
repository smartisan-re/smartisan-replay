import path from "path";
import sharp from "sharp";
import { ANDROID_DPI, STATE_CSS_SELECTORS, type DensityQualifier } from "../android.ts";
import { convertPhysicalPxToCssPx } from "../nine-patch/generator/utils.ts";

export { ANDROID_DPI, STATE_CSS_SELECTORS, type DensityQualifier };

export type DensityGroup = {
	qualifier: DensityQualifier | undefined;
	files: Record<string, string>;
};

export async function generateDensityComponent(
	name: string,
	groups: DensityGroup[],
	folderPath: string,
): Promise<{ css: string; tsx: string }> {
	const sorted = [...groups].sort((a, b) => {
		const dpiA = a.qualifier ? ANDROID_DPI[a.qualifier] : ANDROID_DPI.mdpi;
		const dpiB = b.qualifier ? ANDROID_DPI[b.qualifier] : ANDROID_DPI.mdpi;
		return dpiB - dpiA;
	});

	const [highest, ...rest] = sorted;
	if (!highest) throw new Error("No density variants provided");

	const states = collectStates(groups);

	const highestDpi = highest.qualifier ? ANDROID_DPI[highest.qualifier] : ANDROID_DPI.mdpi;
	const normalFile = highest.files.normal;
	if (!normalFile) throw new Error("Missing normal state file for highest density");

	const { width, height } = await sharp(path.join(folderPath, normalFile)).metadata();
	if (!width || !height) throw new Error("Could not read image dimensions");

	const highestCssWidth = convertPhysicalPxToCssPx(width, highestDpi);
	const highestCssHeight = convertPhysicalPxToCssPx(height, highestDpi);

	const cssLines: string[] = [
		`.root {`,
		`  display: inline-block;`,
		`  min-inline-size: ${highestCssWidth}px;`,
		`  min-block-size: ${highestCssHeight}px;`,
		`  background: center / 100% 100% no-repeat url("./${normalFile}");`,
	];
	appendStateLines(cssLines, highest, states, "  ");
	cssLines.push(`}`);

	for (const group of rest) {
		const dpi = group.qualifier ? ANDROID_DPI[group.qualifier] : ANDROID_DPI.mdpi;
		const groupNormalFile = group.files.normal;

		cssLines.push(``, `@media (resolution < ${dpi}dpi) {`, `  .root {`);

		if (groupNormalFile) {
			const meta = await sharp(path.join(folderPath, groupNormalFile)).metadata();
			if (meta.width && meta.height) {
				const cssWidth = convertPhysicalPxToCssPx(meta.width, dpi);
				const cssHeight = convertPhysicalPxToCssPx(meta.height, dpi);
				if (cssWidth !== highestCssWidth) {
					cssLines.push(`    min-inline-size: ${cssWidth}px;`);
				}
				if (cssHeight !== highestCssHeight) {
					cssLines.push(`    min-block-size: ${cssHeight}px;`);
				}
			}
			cssLines.push(`    background: center / 100% 100% no-repeat url("./${groupNormalFile}");`);
		}

		appendStateLines(cssLines, group, states, "    ");
		cssLines.push(`  }`, `}`);
	}

	const css = cssLines.join("\n") + "\n";

	const tsx = [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		`import clsx from "clsx";`,
		``,
		`export default function ${name}({class: propClass, ...props}: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={clsx(classes.root, propClass)} {...props} />`,
		`  );`,
		`}`,
		``,
	].join("\n");

	return { css, tsx };
}

function collectStates(groups: DensityGroup[]): string[] {
	const stateSet = new Set<string>();
	for (const group of groups) {
		for (const state of Object.keys(group.files)) {
			if (state !== "normal") stateSet.add(state);
		}
	}
	return [...stateSet];
}

function appendStateLines(
	lines: string[],
	group: DensityGroup,
	states: string[],
	indent: string,
): void {
	for (const state of states) {
		const selector = STATE_CSS_SELECTORS[state];
		if (!selector) continue;

		const fileName = group.files[state];
		if (fileName) {
			lines.push(
				``,
				`${indent}${selector} {`,
				`${indent}  background: center / 100% 100% no-repeat url("./${fileName}");`,
				`${indent}}`,
			);
		} else {
			const fallback = group.files.normal;
			lines.push(
				``,
				`${indent}/* ${state}: no asset for this density, falling back to normal */`,
				`${indent}${selector} {`,
				`${indent}  background: center / 100% 100% no-repeat url("./${fallback}");`,
				`${indent}}`,
			);
		}
	}
}
