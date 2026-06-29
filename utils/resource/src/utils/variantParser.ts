const DPI_ALIAS = {
	xxxhdpi: 640,
	xxhdpi: 480,
	xhdpi: 320,
	hdpi: 240,
	mdpi: 160,
} as const;

export interface FileNameInfo {
	filename: string;
	resourceName: string;
	variant: {
		type: "dpi";
		dpi: number;
		name: string;
	};
}

export function parseResourceFilename(filename: string): FileNameInfo {
	let suffix: string | null | undefined;

	switch (true) {
		case filename.endsWith(".9.png"):
			suffix = ".9.png";
			break;
		case filename.endsWith(".png"):
			suffix = ".png";
			break;
		case filename.endsWith(".webp"):
			suffix = ".webp";
			break;
		case filename.indexOf(".") === -1:
			suffix = null;
			break;
		default:
			throw new Error(`Unsupported file type for ${filename}`);
	}

	const fileNameWithoutSuffix = suffix ? filename.slice(0, suffix.length * -1) : filename;

	const charAtPosition = fileNameWithoutSuffix.indexOf("@");

	const resourceName = fileNameWithoutSuffix.substring(0, charAtPosition);

	if (charAtPosition === -1) {
		throw new Error(`File name ${filename} does not contain a variant suffix`);
	}

	const variantString = fileNameWithoutSuffix.slice(charAtPosition + 1);

	let variant: FileNameInfo["variant"] | undefined;

	if (variantString in DPI_ALIAS) {
		variant = {
			type: "dpi",
			dpi: DPI_ALIAS[variantString as keyof typeof DPI_ALIAS],
			name: variantString,
		};
	} else {
		const matchResult = variantString.match(/^(\d+)(?=dpi$)/);

		if (matchResult) {
			variant = {
				type: "dpi",
				dpi: Number.parseInt(matchResult[0]),
				name: variantString,
			};
		} else {
			throw new Error(`Unsupported variant type for ${variantString}`);
		}
	}

	return {
		filename,
		resourceName,
		variant,
	};
}
