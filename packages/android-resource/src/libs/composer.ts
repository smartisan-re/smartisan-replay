import { ANDROID_DPI, STATE_CSS_SELECTORS, type DensityQualifier } from "./android.ts";
import type { NinePatchCssFragments } from "./nine-patch/types.ts";

export type NinePatchVariantInput = {
	qualifier: DensityQualifier | undefined;
	state: string;
	fragments: NinePatchCssFragments;
};

export function composeNinePatchComponent(
	name: string,
	variants: NinePatchVariantInput[],
): { css: string; tsx: string } {
	if (variants.length === 0) {
		throw new Error("No nine-patch variants provided");
	}

	const firstType: "single" | "multiple" = variants[0]!.fragments.type;
	for (const v of variants) {
		if (v.fragments.type !== firstType) {
			throw new Error(
				`Inconsistent nine-patch types: expected "${firstType}" but got "${v.fragments.type}".`,
			);
		}
	}

	const densityMap = new Map<DensityQualifier | undefined, Map<string, NinePatchCssFragments>>();
	for (const v of variants) {
		let stateMap = densityMap.get(v.qualifier);
		if (!stateMap) {
			stateMap = new Map();
			densityMap.set(v.qualifier, stateMap);
		}
		stateMap.set(v.state, v.fragments);
	}

	const sortedDensities = [...densityMap.entries()].sort((a, b) => {
		const dpiA = a[0] ? ANDROID_DPI[a[0]] : ANDROID_DPI.mdpi;
		const dpiB = b[0] ? ANDROID_DPI[b[0]] : ANDROID_DPI.mdpi;
		return dpiB - dpiA;
	});

	const allStates = [...new Set(variants.filter((v) => v.state !== "normal").map((v) => v.state))];

	const cssLines: string[] = [];
	const [highestDensity, ...restDensities] = sortedDensities;

	appendDensityBlock(cssLines, highestDensity![1], allStates, firstType, "");

	for (const [qualifier, stateMap] of restDensities) {
		const dpi = qualifier ? ANDROID_DPI[qualifier] : ANDROID_DPI.mdpi;
		cssLines.push(``, `@media (resolution < ${dpi}dpi) {`);
		appendDensityBlock(cssLines, stateMap, allStates, firstType, "  ");
		cssLines.push(`}`);
	}

	const css = cssLines.join("\n") + "\n";
	const tsx = generateTsx(name, variants[0]!.fragments);

	return { css, tsx };
}

function appendDensityBlock(
	lines: string[],
	stateMap: Map<string, NinePatchCssFragments>,
	allStates: string[],
	type: "single" | "multiple",
	indent: string,
): void {
	const normal = stateMap.get("normal");
	if (!normal) throw new Error("Missing normal state variant");

	if (type === "single" && normal.type === "single") {
		lines.push(
			`${indent}.root {`,
			...indentLines(normal.root.allStyles, `${indent}  `),
			`${indent}}`,
		);

		for (const state of allStates) {
			const cssSelector = STATE_CSS_SELECTORS[state];
			if (!cssSelector) continue;

			const stateFragments = stateMap.get(state) ?? normal;
			if (stateFragments.type !== "single") continue;

			if (!stateMap.has(state)) {
				lines.push(
					``,
					`${indent}/* ${state}: no asset for this density, falling back to normal */`,
				);
			}

			lines.push(
				`${indent}${cssSelector.replace("&", ".root")} {`,
				...indentLines(stateFragments.root.imageStyles, `${indent}  `),
				`${indent}}`,
			);
		}
	} else if (type === "multiple" && normal.type === "multiple") {
		lines.push(
			`${indent}.root {`,
			...indentLines(normal.root.allStyles, `${indent}  `),
			``,
			`${indent}  .background {`,
			...indentLines(normal.background.allStyles, `${indent}    `),
			`${indent}  }`,
			``,
			`${indent}  .inner {`,
			...indentLines(normal.inner.layoutStyles, `${indent}    `),
			`${indent}  }`,
			`${indent}}`,
		);

		for (const state of allStates) {
			const cssSelector = STATE_CSS_SELECTORS[state];
			if (!cssSelector) continue;

			const stateFragments = stateMap.get(state) ?? normal;
			if (stateFragments.type !== "multiple") continue;

			if (!stateMap.has(state)) {
				lines.push(
					``,
					`${indent}/* ${state}: no asset for this density, falling back to normal */`,
				);
			}

			lines.push(
				``,
				`${indent}${cssSelector.replace("&", ".root")} {`,
				`${indent}  .background {`,
				...indentLines(stateFragments.background.allStyles, `${indent}    `),
				`${indent}  }`,
				`${indent}}`,
			);
		}
	}
}

function generateTsx(name: string, fragments: NinePatchCssFragments): string {
	if (fragments.type === "single") {
		return [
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
	}

	const cellCount = (fragments.background.allStyles.match(/nth-child/g) ?? []).length;

	return [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		`import clsx from "clsx";`,
		``,
		`interface ${name}Props {`,
		`  rootProps?: JSX.HTMLAttributes<HTMLDivElement>;`,
		`  innerProps?: JSX.HTMLAttributes<HTMLDivElement>;`,
		`}`,
		``,
		`export default function ${name}({rootProps: {rootClass, ...rootProps}, innerProps: {innerClass, ...innerProps}}: ${name}Props) {`,
		`  return (`,
		`    <div class={clsx(classes.root, rootClass)} {...rootProps} />`,
		`      <div class={classes.background}>`,
		`        {Array.from({ length: ${cellCount} }).map(() => (`,
		`          <div />`,
		`        ))}`,
		`      </div>`,
		`      <div class={clsx(classes.inner, innerClass)} {...innerProps} />`,
		`    </div>`,
		`  );`,
		`}`,
		``,
	].join("\n");
}

function indentLines(content: string, indent: string): string[] {
	return content.split("\n").map((line) => (line ? `${indent}${line}` : line));
}
