export const ANDROID_DPI = {
	xxxhdpi: 640,
	xxhdpi: 480,
	xhdpi: 320,
	hdpi: 240,
	mdpi: 160,
} as const;

export type DensityQualifier = keyof typeof ANDROID_DPI;

export const STATE_CSS_SELECTORS: Record<string, string> = {
	pressed: "&:active",
	hovered: "&:hover",
	focused: "&:focus-visible",
	selected: '&[aria-selected="true"]',
	checked: "&:checked",
	enabled: "&:enabled",
	disabled: "&:disabled",
	// activated: "TODO",
	// window_focused: "TODO",
};

export type DensityGroup = {
	qualifier: DensityQualifier | undefined;
	files: Record<string, string>;
};

export function generateDensityComponent(
	name: string,
	groups: DensityGroup[],
): { css: string; tsx: string } {
	const sorted = [...groups].sort((a, b) => {
		const dpiA = a.qualifier ? ANDROID_DPI[a.qualifier] : ANDROID_DPI.mdpi;
		const dpiB = b.qualifier ? ANDROID_DPI[b.qualifier] : ANDROID_DPI.mdpi;
		return dpiB - dpiA;
	});

	const [highest, ...rest] = sorted;
	if (!highest) throw new Error("No density variants provided");

	const states = collectStates(groups);

	const cssLines: string[] = [`.root {`, `  background: url("./${highest.files.normal}");`];
	appendStateLines(cssLines, highest, states, "  ");
	cssLines.push(`}`);

	for (const group of rest) {
		const dpi = group.qualifier ? ANDROID_DPI[group.qualifier] : ANDROID_DPI.mdpi;
		cssLines.push(
			``,
			`@media (resolution < ${dpi}dpi) {`,
			`  .root {`,
			`    background: url("./${group.files.normal}");`,
		);
		appendStateLines(cssLines, group, states, "    ");
		cssLines.push(`  }`, `}`);
	}

	const css = cssLines.join("\n") + "\n";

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
				`${indent}  background: url("./${fileName}");`,
				`${indent}}`,
			);
		} else {
			const fallback = group.files.normal;
			lines.push(
				``,
				`${indent}/* ${state}: no asset for this density, falling back to normal */`,
				`${indent}${selector} {`,
				`${indent}  background: url("./${fallback}");`,
				`${indent}}`,
			);
		}
	}
}
