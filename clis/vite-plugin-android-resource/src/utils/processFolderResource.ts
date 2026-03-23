import fs from "fs/promises";
import path from "path";
import { generateNinePatchComponent, type NinePatchCssFragments } from "@workspace-clis/nine-patch";
import { startCase } from "es-toolkit";
import type { AndroidResourceConfig } from "../types.ts";
import {
	ANDROID_DPI,
	generateDensityComponent,
	STATE_CSS_SELECTORS,
	type DensityGroup,
	type DensityQualifier,
} from "./generateDensityComponent.ts";
import { loadConfig } from "./loadConfig.ts";

export async function processFolderResource(name: string, dir: string): Promise<void> {
	const folderPath = path.join(dir, name);
	const files = await fs.readdir(folderPath);

	const configPath = path.join(folderPath, `${name}.config.ts`);
	let config: AndroidResourceConfig | undefined;
	try {
		config = await loadConfig(configPath);
	} catch (e) {
		if (files.includes(`${name}.config.ts`)) {
			console.warn(`[android-resource] failed to load config: ${name}/${name}.config.ts`, e);
		}
	}

	const stateSuffix = config?.stateSuffix ?? {};
	const suffixToState = buildSuffixToStateMap(name, stateSuffix);

	const imageFiles = files.filter((f) => f.endsWith(".png"));
	if (imageFiles.length === 0) return;

	const hasNinePatch = imageFiles.some((f) => f.endsWith(".9.png"));
	const hasPlainPng = imageFiles.some((f) => f.endsWith(".png") && !f.endsWith(".9.png"));

	if (hasNinePatch && hasPlainPng) {
		throw new Error(
			`Folder "${name}" contains mixed .png and .9.png files. All image files must be the same type.`,
		);
	}

	const componentName = "As" + startCase(name.replace(/[^a-zA-Z0-9]/g, "_")).replaceAll(" ", "");

	if (hasPlainPng) {
		await processPlainPngFolder(name, folderPath, imageFiles, suffixToState, componentName);
	} else {
		await processNinePatchFolder(
			name,
			folderPath,
			imageFiles,
			suffixToState,
			componentName,
			config,
		);
	}
}

async function processPlainPngFolder(
	name: string,
	folderPath: string,
	imageFiles: string[],
	suffixToState: Map<string, string>,
	componentName: string,
): Promise<void> {
	const groupMap = new Map<DensityQualifier | undefined, Record<string, string>>();

	for (const f of imageFiles) {
		const parsed = parseImageFileName(f, name, suffixToState);
		if (!parsed) continue;

		if (parsed.qualifier && !(parsed.qualifier in ANDROID_DPI)) {
			throw new Error(`Unknown density qualifier "@${parsed.qualifier}" in file "${f}"`);
		}

		let files = groupMap.get(parsed.qualifier);
		if (!files) {
			files = {};
			groupMap.set(parsed.qualifier, files);
		}
		files[parsed.state] = f;
	}

	if (groupMap.size === 0) {
		throw new Error(
			`Folder "${name}" contains image files but none matched the expected naming pattern. ` +
				`Check that the config file defines the correct stateSuffix.`,
		);
	}

	const hasQualified = [...groupMap.keys()].some((q) => q !== undefined);
	const hasUnqualified = groupMap.has(undefined);
	if (hasQualified && hasUnqualified) {
		throw new Error(
			`Folder "${name}" has a mix of files with and without density qualifiers. ` +
				`All files must either have density qualifiers or none at all.`,
		);
	}

	const groups: DensityGroup[] = [...groupMap.entries()].map(([qualifier, files]) => ({
		qualifier,
		files,
	}));

	const { css, tsx } = generateDensityComponent(componentName, groups);

	await Promise.all([
		fs.writeFile(path.join(folderPath, "index.module.css"), css),
		fs.writeFile(path.join(folderPath, "index.tsx"), tsx),
	]);

	console.log(`[android-resource] processed: ${name}/`);
}

type NinePatchVariant = {
	state: string;
	qualifier: DensityQualifier | undefined;
	fileName: string;
	sliceDir: string;
	result: Awaited<ReturnType<typeof generateNinePatchComponent>>;
};

async function processNinePatchFolder(
	name: string,
	folderPath: string,
	imageFiles: string[],
	suffixToState: Map<string, string>,
	componentName: string,
	config: AndroidResourceConfig | undefined,
): Promise<void> {
	const parsedFiles: {
		state: string;
		qualifier: DensityQualifier | undefined;
		fileName: string;
	}[] = [];
	for (const f of imageFiles) {
		const parsed = parseImageFileName(f, name, suffixToState);
		if (!parsed) continue;
		if (parsed.qualifier && !(parsed.qualifier in ANDROID_DPI)) {
			throw new Error(`Unknown density qualifier "@${parsed.qualifier}" in file "${f}"`);
		}
		parsedFiles.push({ ...parsed, fileName: f });
	}

	if (parsedFiles.length === 0) {
		throw new Error(
			`Folder "${name}" contains .9.png files but none matched the expected naming pattern. ` +
				`Check that the config file defines the correct stateSuffix.`,
		);
	}

	const hasQualified = parsedFiles.some((f) => f.qualifier !== undefined);
	const hasUnqualified = parsedFiles.some((f) => f.qualifier === undefined);
	if (hasQualified && hasUnqualified) {
		throw new Error(
			`Folder "${name}" has a mix of .9.png files with and without density qualifiers. ` +
				`All files must either have density qualifiers or none at all.`,
		);
	}

	const variants: NinePatchVariant[] = await Promise.all(
		parsedFiles.map(async (pf) => {
			const filePath = path.join(folderPath, pf.fileName);
			const buffer = await fs.readFile(filePath);
			const sliceDir = pf.fileName.replace(/\.png$/, "");
			const result = await generateNinePatchComponent(
				buffer,
				componentName,
				config?.ninePatch,
				`${sliceDir}/`,
			);
			return { ...pf, sliceDir, result };
		}),
	);

	const firstType: "single" | "multiple" = variants[0]!.result.cssFragments.type;
	for (const v of variants) {
		if (v.result.cssFragments.type !== firstType) {
			throw new Error(
				`Folder "${name}" has inconsistent nine-patch types across variants. ` +
					`"${variants[0]!.fileName}" is "${firstType}" but "${v.fileName}" is "${v.result.cssFragments.type}".`,
			);
		}
	}

	const densityMap = new Map<DensityQualifier | undefined, Map<string, NinePatchVariant>>();
	for (const v of variants) {
		let stateMap = densityMap.get(v.qualifier);
		if (!stateMap) {
			stateMap = new Map();
			densityMap.set(v.qualifier, stateMap);
		}
		stateMap.set(v.state, v);
	}

	const sortedDensities = [...densityMap.entries()].sort((a, b) => {
		const dpiA = a[0] ? ANDROID_DPI[a[0]] : ANDROID_DPI.mdpi;
		const dpiB = b[0] ? ANDROID_DPI[b[0]] : ANDROID_DPI.mdpi;
		return dpiB - dpiA;
	});

	const allStates = [...new Set(variants.filter((v) => v.state !== "normal").map((v) => v.state))];

	const cssLines: string[] = [];
	const [highestDensity, ...restDensities] = sortedDensities;

	appendNinePatchDensityBlock(cssLines, highestDensity![1], allStates, firstType, "");

	for (const [qualifier, stateMap] of restDensities) {
		const dpi = qualifier ? ANDROID_DPI[qualifier] : ANDROID_DPI.mdpi;
		cssLines.push(``, `@media (resolution < ${dpi}dpi) {`);
		appendNinePatchDensityBlock(cssLines, stateMap, allStates, firstType, "  ");
		cssLines.push(`}`);
	}

	const firstFragments = variants[0]!.result.cssFragments;
	const tsx = generateNinePatchTsx(componentName, firstFragments);

	const writePromises: Promise<unknown>[] = [
		fs.writeFile(path.join(folderPath, "index.module.css"), cssLines.join("\n") + "\n"),
		fs.writeFile(path.join(folderPath, "index.tsx"), tsx),
	];

	for (const v of variants) {
		const sliceDirPath = path.join(folderPath, v.sliceDir);
		writePromises.push(
			fs
				.mkdir(sliceDirPath, { recursive: true })
				.then(() =>
					Promise.all(
						v.result.slices.map((slice) =>
							fs.writeFile(path.join(sliceDirPath, slice.name), slice.buffer),
						),
					),
				),
		);
	}

	await Promise.all(writePromises);
	console.log(`[android-resource] processed: ${name}/ (nine-patch)`);
}

function appendNinePatchDensityBlock(
	lines: string[],
	stateMap: Map<string, NinePatchVariant>,
	allStates: string[],
	type: "single" | "multiple",
	indent: string,
): void {
	const normal = stateMap.get("normal");
	if (!normal) throw new Error("Missing normal state variant");

	const fragments = normal.result.cssFragments;

	if (type === "single" && fragments.type === "single") {
		lines.push(
			`${indent}.root {`,
			...indentLines(fragments.root.allStyles, `${indent}  `),
			`${indent}}`,
		);

		for (const state of allStates) {
			const cssSelector = STATE_CSS_SELECTORS[state];
			if (!cssSelector) continue;

			const stateVariant = stateMap.get(state);
			const stateFragments = (stateVariant ?? normal).result.cssFragments;
			if (stateFragments.type !== "single") continue;

			if (!stateVariant) {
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
	} else if (type === "multiple" && fragments.type === "multiple") {
		lines.push(
			`${indent}.root {`,
			...indentLines(fragments.root.allStyles, `${indent}  `),
			``,
			`${indent}  .background {`,
			...indentLines(fragments.background.allStyles, `${indent}    `),
			`${indent}  }`,
			``,
			`${indent}  .inner {`,
			...indentLines(fragments.inner.layoutStyles, `${indent}    `),
			`${indent}  }`,
			`${indent}}`,
		);

		for (const state of allStates) {
			const cssSelector = STATE_CSS_SELECTORS[state];
			if (!cssSelector) continue;

			const stateVariant = stateMap.get(state);
			const stateFragments = (stateVariant ?? normal).result.cssFragments;
			if (stateFragments.type !== "multiple") continue;

			if (!stateVariant) {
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

function generateNinePatchTsx(name: string, fragments: NinePatchCssFragments): string {
	if (fragments.type === "single") {
		return [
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
	}

	const cellCount = (fragments.background.allStyles.match(/nth-child/g) ?? []).length;

	return [
		`import type { JSX } from "solid-js";`,
		`import classes from "./index.module.css";`,
		``,
		`export default function ${name}(props: JSX.HTMLAttributes<HTMLDivElement>) {`,
		`  return (`,
		`    <div class={classes.root}>`,
		`      <div class={classes.background}>`,
		`        {Array.from({ length: ${cellCount} }).map(() => (`,
		`          <div />`,
		`        ))}`,
		`      </div>`,
		`      <div class={classes.inner} {...props} />`,
		`    </div>`,
		`  );`,
		`}`,
		``,
	].join("\n");
}

function indentLines(content: string, indent: string): string[] {
	return content.split("\n").map((line) => (line ? `${indent}${line}` : line));
}

function buildSuffixToStateMap(
	name: string,
	stateSuffix: NonNullable<AndroidResourceConfig["stateSuffix"]>,
): Map<string, string> {
	const map = new Map<string, string>();
	for (const [state, suffix] of Object.entries(stateSuffix)) {
		if (suffix != null) {
			map.set(`${name}${suffix}`, state);
		}
	}
	if (!map.has(name)) {
		map.set(name, "normal");
	}
	return map;
}

function parseImageFileName(
	fileName: string,
	baseName: string,
	suffixToState: Map<string, string>,
): { state: string; qualifier: DensityQualifier | undefined } | undefined {
	const ext = fileName.endsWith(".9.png") ? ".9.png" : ".png";
	const withoutExt = fileName.slice(0, -ext.length);

	const atIndex = withoutExt.indexOf("@");
	const prefix = atIndex !== -1 ? withoutExt.slice(0, atIndex) : withoutExt;
	const qualifier =
		atIndex !== -1 ? (withoutExt.slice(atIndex + 1) as DensityQualifier) : undefined;

	const state = suffixToState.get(prefix);
	if (!state) return undefined;

	return { state, qualifier };
}
