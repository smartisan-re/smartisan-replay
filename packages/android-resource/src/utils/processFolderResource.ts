import fs from "fs/promises";
import path from "path";
import { startCase } from "es-toolkit";
import { ANDROID_DPI, type DensityQualifier } from "../libs/android.ts";
import { composeNinePatchComponent, type NinePatchVariantInput } from "../libs/composer.ts";
import { generateDensityComponent, type DensityGroup } from "../libs/density/generator.ts";
import { generateNinePatchComponent } from "../libs/nine-patch/index.ts";
import type { AndroidResourceConfig } from "../types.ts";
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

	const componentName =
		"Drawable" + startCase(name.replace(/[^a-zA-Z0-9]/g, "_")).replaceAll(" ", "");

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

	const { css, tsx } = await generateDensityComponent(componentName, groups, folderPath);

	await Promise.all([
		fs.writeFile(path.join(folderPath, "index.module.css"), css),
		fs.writeFile(path.join(folderPath, "index.tsx"), tsx),
	]);

	console.log(`[android-resource] processed: ${name}/`);
}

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

	const generated = await Promise.all(
		parsedFiles.map(async (pf) => {
			const filePath = path.join(folderPath, pf.fileName);
			const buffer = await fs.readFile(filePath);
			const sliceDir = pf.fileName.replace(/\.png$/, "");
			const ninePatchConfig = pf.qualifier
				? { purposeResolution: ANDROID_DPI[pf.qualifier], ...config?.ninePatch }
				: config?.ninePatch;
			const result = await generateNinePatchComponent(
				buffer,
				componentName,
				ninePatchConfig,
				`${sliceDir}/`,
			);
			return { ...pf, sliceDir, result };
		}),
	);

	const variants: NinePatchVariantInput[] = generated.map((g) => ({
		qualifier: g.qualifier,
		state: g.state,
		fragments: g.result.cssFragments,
	}));

	const { css, tsx } = composeNinePatchComponent(componentName, variants);

	const writePromises: Promise<unknown>[] = [
		fs.writeFile(path.join(folderPath, "index.module.css"), css),
		fs.writeFile(path.join(folderPath, "index.tsx"), tsx),
	];

	for (const g of generated) {
		const sliceDirPath = path.join(folderPath, g.sliceDir);
		writePromises.push(
			fs
				.mkdir(sliceDirPath, { recursive: true })
				.then(() =>
					Promise.all(
						g.result.slices.map((slice) =>
							fs.writeFile(path.join(sliceDirPath, slice.name), slice.buffer),
						),
					),
				),
		);
	}

	await Promise.all(writePromises);
	console.log(`[android-resource] processed: ${name}/ (nine-patch)`);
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
