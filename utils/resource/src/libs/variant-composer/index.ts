import fs from "fs/promises";
import path from "path";
import { GENERATED_SCSS_COMMENT, SCSS_UTILS_IMPORT_PATH } from "../../utils/consts.ts";
import { convertPhysicalPxToDp } from "../../utils/convertPhysicalPxToDp.ts";
import { type FileNameInfo, parseResourceFilename } from "../../utils/variantParser.ts";
import generateContentMixinAggregates from "./generateContentMixinAggregates.ts";
import { parseImage } from "./parser.ts";
import type { ParseImageResult } from "./types.ts";

type ListenedItemInfo =
	| { type: "normalImage"; variantsString: string; fileName: string }
	| { type: "ninePatch"; variantsString: string; fileName: string }
	| { type: "ninePatchOutput"; variantsString: string; dirName: string };

const NORMAL_IMAGE_EXTENSIONS = [".png", ".webp"] as const;

export default async function generateVariantComposerComponent(
	dir: string,
	resourceName: string,
	outDir: string,
) {
	const entries = await fs.readdir(dir, { withFileTypes: true });
	const prefix = `${resourceName}@`;

	const variants: ListenedItemInfo[] = [];

	for (const entry of entries) {
		if (!entry.name.startsWith(prefix)) continue;

		if (entry.isFile()) {
			if (entry.name.endsWith(".9.png")) {
				const variantsString = entry.name.slice(prefix.length, -".9.png".length);
				variants.push({ type: "ninePatch", variantsString, fileName: entry.name });
			} else {
				const extension = NORMAL_IMAGE_EXTENSIONS.find((ext) => entry.name.endsWith(ext));
				if (extension) {
					const variantsString = entry.name.slice(prefix.length, -extension.length);
					variants.push({ type: "normalImage", variantsString, fileName: entry.name });
				}
			}
		} else if (entry.isDirectory()) {
			// ninePatch 生成的文件夹，如 boo@hdpi/
			// NOTE: 暂不对生成物文件夹做校验
			const variantsString = entry.name.slice(prefix.length);
			variants.push({ type: "ninePatchOutput", variantsString, dirName: entry.name });
		}
	}

	if (variants.length === 0) return;

	const types = new Set(variants.map((v) => v.type));

	let result: { scss: string } | undefined;

	// NOTE: 目前假设同一资源名下不会混合普通图片和 .9.png，
	// 如果未来出现混合情况需要额外处理。
	if (types.has("normalImage") && !types.has("ninePatch") && !types.has("ninePatchOutput")) {
		const imageVariants = variants.filter(
			(v): v is ListenedItemInfo & { type: "normalImage" } => v.type === "normalImage",
		);
		result = await generateFromImageVariants(dir, resourceName, imageVariants, outDir);
	} else if (
		!types.has("normalImage") &&
		(types.has("ninePatch") || types.has("ninePatchOutput"))
	) {
		const ninePatchVariants = variants.filter(
			(v): v is ListenedItemInfo & { type: "ninePatch" | "ninePatchOutput" } =>
				v.type !== "normalImage",
		);
		result = await generateFromNinePatchVariants(dir, resourceName, ninePatchVariants, outDir);
	} else {
		console.warn(
			`[variant-composer] ${resourceName}: mixed normal image and .9.png variants found, skipping`,
		);
	}

	if (result) {
		await fs.writeFile(`${dir}/${resourceName}.scss`, result.scss);
	}
}

async function generateFromImageVariants(
	_dir: string,
	resourceName: string,
	variants: Array<ListenedItemInfo & { type: "normalImage" }>,
	_outDir: string,
) {
	// 解析并校验密度变体
	const resolved: Array<FileNameInfo & { image: ParseImageResult }> = [];

	for (const v of variants) {
		const imageFileInfo = parseResourceFilename(v.fileName);

		const imagePath = path.join(_dir, `${v.fileName}`);
		const buffer = await fs.readFile(imagePath);
		const imageInfo = await parseImage(buffer);

		resolved.push({ ...imageFileInfo, image: imageInfo });
	}

	// 从高密度到低密度排列
	resolved.sort((a, b) => b.variant.dpi - a.variant.dpi);
	const highest = resolved[0];
	if (!highest) return { scss: "" };

	let backgroundImage = `url("./${highest.filename}")`;
	if (resolved.length > 1) {
		const sources = resolved.map(
			({ filename, variant }) => `url("./${filename}") ${variant.dpi / 160}x`,
		);
		backgroundImage = `image-set(\n${sources.join(",\n")}\n)`;
	}

	const scss = [
		GENERATED_SCSS_COMMENT,
		"",
		`@use "${SCSS_UTILS_IMPORT_PATH}" as *;`,
		"",
		`$inline-size: ${convertPhysicalPxToDp(highest.image.width, highest.variant.dpi)};`,
		`$block-size: ${convertPhysicalPxToDp(highest.image.height, highest.variant.dpi)};`,
		`$background-image: ${backgroundImage};`,
		...(resolved.length > 1
			? resolved.flatMap((variant) => [
					`$${variant.variant.type}_${variant.variant.name}_inline-size: ${convertPhysicalPxToDp(variant.image.width, variant.variant.dpi)};`,
					`$${variant.variant.type}_${variant.variant.name}_block-size: ${convertPhysicalPxToDp(variant.image.height, variant.variant.dpi)};`,
				])
			: []),
		"",
		"@mixin withBackgroundImage {",
		"@content($background-image);",
		"}",
		"",
		`@mixin withSize {`,
		`@content($inline-size, $block-size);`,
		...resolved
			.slice(1)
			.flatMap((variant) => [
				`@media (resolution < ${variant.variant.dpi}dpi) {`,
				`@content($${variant.variant.type}_${variant.variant.name}_inline-size, $${variant.variant.type}_${variant.variant.name}_block-size);`,
				`}`,
			]),
		"}",
		"",
		`@mixin layoutStyles {`,
		`inline-size: dp($inline-size);`,
		`block-size: dp($block-size);`,
		...resolved
			.slice(1)
			.flatMap((variant) => [
				`@media (resolution < ${variant.variant.dpi}dpi) {`,
				`inline-size: dp($${variant.variant.type}_${variant.variant.name}_inline-size);`,
				`block-size: dp($${variant.variant.type}_${variant.variant.name}_block-size);`,
				`}`,
			]),
		"}",
		"",
		`@mixin paintingStyles {`,
		"background: 0 0 / 100% 100% no-repeat $background-image;",
		"}",
		"",
		`@mixin styles {`,
		"@include layoutStyles;",
		"@include paintingStyles;",
		"}",
	].join("\n");

	return { scss };
}

async function generateFromNinePatchVariants(
	_dir: string,
	resourceName: string,
	variants: Array<ListenedItemInfo & { type: "ninePatch" | "ninePatchOutput" }>,
	_outDir: string,
) {
	// 解析并校验密度变体
	const resolved: Array<FileNameInfo & { scss: string }> = [];

	for (const v of variants) {
		if (v.type === "ninePatch") continue;

		const ninePatchOutputFolderInfo = parseResourceFilename(v.dirName);
		const scss = await fs
			.readFile(`${_dir}/${ninePatchOutputFolderInfo.filename}/index.scss`, "utf-8")
			.catch(() => "");

		resolved.push({ ...ninePatchOutputFolderInfo, scss });
	}

	// 从高密度到低密度排列
	resolved.sort((a, b) => b.variant.dpi - a.variant.dpi);

	if (!resolved[0]?.filename) {
		return { scss: "" };
	}

	const highestScss = resolved[0].scss || null;
	const contentMixins = generateContentMixinAggregates(resolved);

	let scss: string | undefined;

	if (highestScss && highestScss.indexOf("paintingBoxCount") >= 0) {
		console.warn("qw");
		scss = [
			GENERATED_SCSS_COMMENT,
			"",
			...resolved.map(
				(variants) => `@use "./${variants.filename}/index.scss" as dpi_${variants.variant.name};`,
			),
			"",
			`$paintingBoxCount: dpi_${resolved[0].variant.name}.$paintingBoxCount;`,
			"",
			...contentMixins,
			`@mixin layoutStyles{`,
			...resolved.flatMap((variants, index) => [
				index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : [],
				`@include dpi_${variants.variant.name}.layoutStyles;`,
				index !== 0 ? ["}"] : [],
				"",
			]),
			`}`,
			"",
			`@mixin paintingStyles {`,
			...resolved.flatMap((variants, index) => [
				index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : [],
				`@include dpi_${variants.variant.name}.paintingStyles;`,
				index !== 0 ? ["}"] : [],
				"",
			]),
			`}`,
			"",
		].join("\n");
	} else {
		scss = [
			GENERATED_SCSS_COMMENT,
			"",
			...resolved.map(
				(variants) => `@use "./${variants.filename}/index.scss" as dpi_${variants.variant.name};`,
			),
			"",
			...contentMixins,
			`@mixin layoutStyles {`,
			...resolved.flatMap((variants, index) => [
				index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : [],

				`@include dpi_${variants.variant.name}.layoutStyles;`,

				index !== 0 ? ["}"] : [],
				"",
			]),
			`}`,
			"",
			`@mixin paintingStyles {`,
			...resolved.flatMap((variants, index) => [
				index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : [],

				`@include dpi_${variants.variant.name}.paintingStyles;`,

				index !== 0 ? ["}"] : [],
				"",
			]),
			`}`,
			"",
			`@mixin styles {`,
			...resolved.flatMap((variants, index) => [
				index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : [],

				`@include dpi_${variants.variant.name}.layoutStyles;`,
				`@include dpi_${variants.variant.name}.paintingStyles;`,

				index !== 0 ? ["}"] : [],
				"",
			]),
			`}`,
			"",
		].join("\n");
	}

	return { scss };
}
