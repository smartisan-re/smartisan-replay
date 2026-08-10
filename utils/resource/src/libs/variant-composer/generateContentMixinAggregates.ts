import type { FileNameInfo } from "../../utils/variantParser.ts";

const CONTENT_MIXIN_PARAMETERS = {
	withBackgroundImage: ["$background-image"],
	withSize: ["$inline-size", "$block-size"],
	withMinSize: ["$min-inline-size", "$min-block-size"],
	withPadding: [
		"$padding-inline-start",
		"$padding-inline-end",
		"$padding-block-start",
		"$padding-block-end",
	],
} as const;

export default function generateContentMixinAggregates(
	resolved: Array<FileNameInfo & { scss: string }>,
): string[] {
	return Object.entries(CONTENT_MIXIN_PARAMETERS).flatMap(([mixinName, parameters]) => {
		if (!resolved.every(({ scss }) => scss.includes(`@mixin ${mixinName} {`))) return [];

		const parameterList = parameters.join(", ");
		return [
			`@mixin ${mixinName} {`,
			...resolved.flatMap((variants, index) => [
				...(index !== 0 ? [`@media (resolution < ${variants.variant.dpi}dpi) {`] : []),
				`@include dpi_${variants.variant.name}.${mixinName} using (${parameterList}) {`,
				`@content(${parameterList});`,
				`}`,
				...(index !== 0 ? ["}"] : []),
			]),
			`}`,
			"",
		];
	});
}
