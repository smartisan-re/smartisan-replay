export type NinePatchConfig = {
	[key in "stretchable.x" | "stretchable.y"]?: {
		ignore?: boolean;
		ignoreLeadingOnePixelArea?: boolean;
		ignoreTrailingOnePixelArea?: boolean;
	};
} & {
	purposeResolution?: number;
};

export type NinePatchCssFragments =
	| {
			type: "single";
			root: {
				allStyles: string;
				imageStyles: string;
				layoutStyles: string;
			};
	  }
	| {
			type: "multiple";
			root: {
				allStyles: string;
			};
			background: {
				allStyles: string;
				imageStyles: string;
			};
			inner: {
				layoutStyles: string;
			};
	  };
