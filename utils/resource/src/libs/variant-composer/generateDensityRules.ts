import type { FileNameInfo } from "../../utils/variantParser.ts";

// 变体按密度降序排列。最高档作为默认值，较低档依次覆盖，直到最小的满足档位。
export default function generateDensityRules<T extends FileNameInfo>(
	variants: T[],
	render: (variant: T) => string[],
): string[] {
	return variants.flatMap((item, index) => {
		const declarations = render(item);
		if (index === 0) return declarations;
		return [`@media (max-resolution: ${item.variant.dpi / 160}dppx) {`, ...declarations, "}"];
	});
}
