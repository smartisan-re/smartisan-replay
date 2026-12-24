import fs from "fs/promises";
import path from "path";
import { GENERATED_SCSS_COMMENT, SCSS_UTILS_IMPORT_PATH } from "../../utils/consts.ts";
import { convertPhysicalPxToDp } from "../../utils/convertPhysicalPxToDp.ts";
import {
	type FileNameInfo,
	NORMAL_IMAGE_EXTENSIONS,
	parseResourceFilename,
} from "../../utils/variantParser.ts";
import generateContentMixinAggregates from "./generateContentMixinAggregates.ts";
import generateDensityRules from "./generateDensityRules.ts";
import { parseImage } from "./parser.ts";

type ListenedItemInfo =
	| { type: "normalImage"; variantsString: string; fileName: string }
	| { type: "ninePatch"; variantsString: string; fileName: string }
	| { type: "ninePatchOutput"; variantsString: string; dirName: string };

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
	const resolved = [];

	for (const { fileName } of variants) {
		const info = parseResourceFilename(fileName);
		const buffer = await fs.readFile(path.join(_dir, fileName));
		const { width, height } = await parseImage(buffer);
		resolved.push({
			...info,
			sizePrefix: `$${info.variant.type}_${info.variant.name}_`,
			width: convertPhysicalPxToDp(width, info.variant.dpi),
			height: convertPhysicalPxToDp(height, info.variant.dpi),
		});
	}

	resolved.sort((a, b) => b.variant.dpi - a.variant.dpi);
	const highest = resolved[0];
	if (!highest) return { scss: "" };

	const sizes = resolved
		.filter((item, index, items) => {
			const previous = items[index - 1];
			return !previous || item.width !== previous.width || item.height !== previous.height;
		})
		.map((item) => {
			const prefix = item === highest ? "$" : item.sizePrefix;
			return { ...item, inlineSize: `${prefix}inline-size`, blockSize: `${prefix}block-size` };
		});

	const scss = [
		GENERATED_SCSS_COMMENT,
		"",
		`@use "${SCSS_UTILS_IMPORT_PATH}" as *;`,
		"",
		`$inline-size: ${highest.width};`,
		`$block-size: ${highest.height};`,
		`$background-image: url("./${highest.filename}");`,
		...(resolved.length > 1
			? resolved.flatMap((item) => [
					`${item.sizePrefix}inline-size: ${item === highest ? "$inline-size" : item.width};`,
					`${item.sizePrefix}block-size: ${item === highest ? "$block-size" : item.height};`,
				])
			: []),
		"",
		"@mixin withBackgroundImage {",
		...generateDensityRules(resolved, (item) => [
			item === highest ? "@content($background-image);" : `@content(url("./${item.filename}"));`,
		]),
		"}",
		"",
		"@mixin withSize {",
		...generateDensityRules(sizes, ({ inlineSize, blockSize }) => [
			`@content(${inlineSize}, ${blockSize});`,
		]),
		"}",
		"",
		"@mixin layoutStyles {",
		...generateDensityRules(sizes, ({ inlineSize, blockSize }) => [
			`inline-size: dp(${inlineSize});`,
			`block-size: dp(${blockSize});`,
		]),
		"}",
		"",
		"@mixin paintingStyles {",
		...generateDensityRules(resolved, (item) => [
			item === highest
				? "background: 0 0 / 100% 100% no-repeat $background-image;"
				: `background-image: url("./${item.filename}");`,
		]),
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

	const hasPaintingBoxes = resolved[0].scss.includes("paintingBoxCount");
	const scss = [
		GENERATED_SCSS_COMMENT,
		"",
		...resolved.map(
			({ filename, variant }) => `@use "./${filename}/index.scss" as dpi_${variant.name};`,
		),
		"",
		...(hasPaintingBoxes
			? [`$paintingBoxCount: dpi_${resolved[0].variant.name}.$paintingBoxCount;`, ""]
			: []),
		...generateContentMixinAggregates(resolved),
		"@mixin layoutStyles {",
		...generateDensityRules(resolved, ({ variant }) => [
			`@include dpi_${variant.name}.layoutStyles;`,
			"",
		]),
		"}",
		"",
		"@mixin paintingStyles {",
		...generateDensityRules(resolved, ({ variant }) => [
			`@include dpi_${variant.name}.paintingStyles;`,
			"",
		]),
		"}",
		"",
		...(hasPaintingBoxes
			? []
			: [
					"@mixin styles {",
					...generateDensityRules(resolved, ({ variant }) => [
						`@include dpi_${variant.name}.layoutStyles;`,
						`@include dpi_${variant.name}.paintingStyles;`,
						"",
					]),
					"}",
					"",
				]),
	].join("\n");

	return { scss };
}
