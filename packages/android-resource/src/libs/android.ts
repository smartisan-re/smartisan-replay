export const ANDROID_DPI = {
	xxxhdpi: 640,
	xxhdpi: 480,
	xhdpi: 320,
	hdpi: 240,
	mdpi: 160,
} as const;

export type DensityQualifier = keyof typeof ANDROID_DPI;

export const STATE_CSS_SELECTORS: Record<string, string> = {
	pressed: "&:active",
	hovered: "&:hover",
	focused: "&:focus-visible",
	selected: '&[aria-selected="true"]',
	checked: "&:checked",
	enabled: "&:enabled",
	disabled: "&:disabled",
	// activated: "TODO",
	// window_focused: "TODO",
};
