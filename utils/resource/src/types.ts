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
