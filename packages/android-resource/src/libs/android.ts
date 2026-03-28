export const ANDROID_DPI = {
	xxxhdpi: 640,
	xxhdpi: 480,
	xhdpi: 320,
	hdpi: 240,
	mdpi: 160,
} as const;

export type DensityQualifier = keyof typeof ANDROID_DPI;
