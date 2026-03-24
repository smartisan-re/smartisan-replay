import fs from "fs/promises";
import path from "path";
import { startCase } from "es-toolkit";
import { ANDROID_DPI, type DensityQualifier } from "../libs/android.ts";
import { generateNinePatchComponent } from "../libs/nine-patch/index.ts";
import type { AndroidResourceConfig } from "../types.ts";
import { loadConfig } from "./loadConfig.ts";

export async function processNinePatch(ninePatchPath: string, dir: string): Promise<void> {
	const rel = path.relative(dir, ninePatchPath);

	const buffer = await fs.readFile(ninePatchPath);
	const name = "Drawable" + startCase(path.basename(ninePatchPath, ".9.png")).replaceAll(" ", "");

	const configPath = ninePatchPath.replace(/\.9\.png$/, ".config.ts");
	let options: AndroidResourceConfig | undefined;
	try {
		options = await loadConfig(configPath);
	} catch {}

	const basename = path.basename(ninePatchPath, ".9.png");
	const atIndex = basename.indexOf("@");
	const qualifierStr = atIndex !== -1 ? basename.slice(atIndex + 1) : undefined;
	const qualifier =
		qualifierStr && qualifierStr in ANDROID_DPI ? (qualifierStr as DensityQualifier) : undefined;

	const ninePatchConfig = qualifier
		? { purposeResolution: ANDROID_DPI[qualifier], ...options?.ninePatch }
		: options?.ninePatch;

	const { css, tsx, slices } = await generateNinePatchComponent(buffer, name, ninePatchConfig);

	const outDir = ninePatchPath.replace(/\.png$/, "");
	await fs.mkdir(outDir, { recursive: true });

	await Promise.all([
		fs.writeFile(path.join(outDir, "index.module.css"), css),
		fs.writeFile(path.join(outDir, "index.tsx"), tsx),
		...slices.map((slice) => fs.writeFile(path.join(outDir, slice.name), slice.buffer)),
	]);

	console.log(`[nine-patch] ${rel} → ${path.relative(dir, outDir)}/`);
}
