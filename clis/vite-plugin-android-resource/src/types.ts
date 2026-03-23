import type { NinePatchConfig } from "@workspace-clis/nine-patch";

export type AndroidResourceConfig = {
	ninePatch?: NinePatchConfig;
	stateSuffix?: {
		normal?: string;
		pressed?: string; // :active
		focused?: string; // :focus-visible
		selected?: string; // [aria-selected="true"]
		checked?: string; // :checked
		enabled?: string; // :enabled
		disabled?: string; // :disabled
		activated?: string; // todo
		window_focused?: string; // todo
	};
};
