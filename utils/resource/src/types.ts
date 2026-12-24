import type { FontSplitProps } from "cn-font-split";
import type { NinePatchConfig } from "./libs/nine-patch/types.ts";

export type AndroidResourceConfig = {
	ninePatch?: NinePatchConfig;
	stateSuffix?: {
		normal?: string;
		pressed?: string;
		hovered?: string;
		focused?: string;
		selected?: string;
		checked?: string;
		enabled?: string;
		disabled?: string;
		activated?: string;
		window_focused?: string;
	};
};

export type FontConfig = Pick<FontSplitProps, "css"> &
	(
		| {
				/** Preserve the complete font in a single WOFF2 file. */
				split: false;
				scanFiles?: never;
				subsets?: never;
				subsetRemainChars?: never;
		  }
		| {
				split?: true;
				scanFiles?: never;
				subsets?: never;
				subsetRemainChars?: never;
		  }
		| {
				split?: true;
				/** Upstream text-scan globs, relative to this font's resources directory. */
				scanFiles: string | string[];
				subsets?: never;
				subsetRemainChars?: boolean;
		  }
		| {
				split?: true;
				scanFiles?: never;
				subsets: NonNullable<FontSplitProps["subsets"]>;
				subsetRemainChars?: boolean;
		  }
	);
