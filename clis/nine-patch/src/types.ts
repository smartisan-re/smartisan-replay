export type NinePatchConfig = {
	[key in "stretchable.x" | "stretchable.y"]?: {
		ignore?: boolean;
		ignoreLeadingOnePixelArea?: boolean;
		ignoreTrailingOnePixelArea?: boolean;
	};
};
