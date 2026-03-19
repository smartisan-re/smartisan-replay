export type NinePatchConfig = {
	[key in "stretchable.x" | "stretchable.y"]?: {
		ignoreLeadingOnePixelArea?: boolean;
		ignoreTrailingOnePixelArea?: boolean;
	};
};
