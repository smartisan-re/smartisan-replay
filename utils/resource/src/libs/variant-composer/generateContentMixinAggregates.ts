import type { FileNameInfo } from "../../utils/variantParser.ts";
import generateDensityRules from "./generateDensityRules.ts";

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
			...generateDensityRules(resolved, ({ variant }) => [
				`@include dpi_${variant.name}.${mixinName} using (${parameterList}) {`,
				`@content(${parameterList});`,
				`}`,
			]),
			`}`,
			"",
		];
	});
}
