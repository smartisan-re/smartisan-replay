import fs from "fs/promises";
import { ANDROID_DPI, type DensityQualifier } from "../android.ts";

type VariantInfo =
	| { type: "png"; variant: string; fileName: string }
	| { type: "ninePatch"; variant: string; fileName: string }
	| { type: "ninePatchOutput"; variant: string; dirName: string };

export default async function generateVariantComposerComponent(
	dir: string,
	resourceName: string,
	outDir: string,
) {
	const entries = await fs.readdir(dir, { withFileTypes: true });
	const prefix = `${resourceName}@`;

	const variants: VariantInfo[] = [];

	for (const entry of entries) {
		if (!entry.name.startsWith(prefix)) continue;

		if (entry.isFile()) {
			if (entry.name.endsWith(".9.png")) {
				const variant = entry.name.slice(prefix.length, -".9.png".length);
				variants.push({ type: "ninePatch", variant, fileName: entry.name });
			} else if (entry.name.endsWith(".png")) {
				const variant = entry.name.slice(prefix.length, -".png".length);
				variants.push({ type: "png", variant, fileName: entry.name });
			}
		} else if (entry.isDirectory()) {
			// ninePatch 生成的文件夹，如 boo@hdpi/
			// NOTE: 暂不对生成物文件夹做校验
			const variant = entry.name.slice(prefix.length);
			variants.push({ type: "ninePatchOutput", variant, dirName: entry.name });
		}
	}

	if (variants.length === 0) return;

	const types = new Set(variants.map((v) => v.type));

	let result: { scss: string } | undefined;

	// NOTE: 目前假设同一资源名下不会混合 .png 和 .9.png，
	// 如果未来出现混合情况需要额外处理。
	if (types.has("png") && !types.has("ninePatch") && !types.has("ninePatchOutput")) {
		const pngVariants = variants.filter(
			(v): v is VariantInfo & { type: "png" } => v.type === "png",
		);
		result = await generateFromPngVariants(dir, resourceName, pngVariants, outDir);
	} else if (!types.has("png") && (types.has("ninePatch") || types.has("ninePatchOutput"))) {
		const ninePatchVariants = variants.filter(
			(v): v is VariantInfo & { type: "ninePatch" | "ninePatchOutput" } => v.type !== "png",
		);
		result = await generateFromNinePatchVariants(dir, resourceName, ninePatchVariants, outDir);
	} else {
		console.warn(
			`[variant-composer] ${resourceName}: mixed .png and .9.png variants found, skipping`,
		);
	}

	if (result) {
		await fs.writeFile(`${dir}/${resourceName}.module.scss`, result.scss);
	}
}

async function generateFromPngVariants(
	_dir: string,
	resourceName: string,
	variants: Array<VariantInfo & { type: "png" }>,
	_outDir: string,
) {
	// 解析并校验密度变体
	const resolved: Array<{ qualifier: DensityQualifier; dpi: number; fileName: string }> = [];

	for (const v of variants) {
		if (!(v.variant in ANDROID_DPI)) {
			console.error(
				`[variant-composer] ${resourceName}: unknown variant "${v.variant}" in ${v.fileName}, aborting`,
			);
			return;
		}
		const qualifier = v.variant as DensityQualifier;
		resolved.push({ qualifier, dpi: ANDROID_DPI[qualifier], fileName: v.fileName });
	}

	// 从高密度到低密度排列
	resolved.sort((a, b) => b.dpi - a.dpi);

	const scss = [
		`/**`,
		` * @generator variantComposer`,
		` */`,
		``,
		"",
		`@mixin style {`,
		"background: 0 0 /  100% 100% no-repeat image-set(",
		...resolved.flatMap((variants, index, array) => [
			`url("./${variants.fileName}") ${variants.dpi / 160}x${array.length > 1 && index < array.length - 1 ? "," : ""}`,
		]),
		`)`,
		"}",
	].join("\n");

	return { scss };
}

async function generateFromNinePatchVariants(
	_dir: string,
	resourceName: string,
	variants: Array<VariantInfo & { type: "ninePatch" | "ninePatchOutput" }>,
	_outDir: string,
) {
	// 解析并校验密度变体
	const resolved: Array<{ qualifier: DensityQualifier; dpi: number; dirName: string }> = [];

	for (const v of variants) {
		if (v.type === "ninePatch") continue;

		if (!(v.variant in ANDROID_DPI)) {
			console.error(
				`[variant-composer] ${resourceName}: unknown variant "${v.variant}" in ${v.dirName}, aborting`,
			);
			return;
		}

		const qualifier = v.variant as DensityQualifier;
		resolved.push({
			qualifier,
			dpi: ANDROID_DPI[qualifier],
			dirName: v.dirName,
		});
	}

	// 从高密度到低密度排列
	resolved.sort((a, b) => b.dpi - a.dpi);

	const scss = [
		`/**`,
		` * @generator variantComposer`,
		` */`,
		``,

		...resolved.map(
			(variants) => `@use "./${variants.dirName}/index.module.scss" as ${variants.qualifier};`,
		),

		"",

		`@mixin style {`,
		...resolved.flatMap((variants, index) => [
			index !== 0 ? [`@media (resolutiion < ${variants.dpi}dpi) {`] : [],

			`@include ${variants.qualifier}.layoutStyles;`,
			`@include ${variants.qualifier}.paintingStyles;`,

			index !== 0 ? ["}"] : [],
			"",
		]),
		`}`,
		"",
	].join("\n");

	return { scss };
}
