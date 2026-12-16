import { description, title } from "./basic";

export function socialMetadata(origin: string) {
	const url = new URL("/", origin);
	const image = new URL("social-preview.jpg", url);

	return [
		`<link rel="canonical" href="${url}" />`,
		'<meta property="og:type" content="website" />',
		'<meta property="og:locale" content="zh_CN" />',
		`<meta property="og:url" content="${url}" />`,
		`<meta property="og:site_name" content="${title}" />`,
		`<meta property="og:title" content="${title}" />`,
		`<meta property="og:description" content="${description}" />`,
		`<meta property="og:image" content="${image}" />`,
		'<meta property="og:image:width" content="1200" />',
		'<meta property="og:image:height" content="630" />',
		`<meta property="og:image:alt" content="${title}" />`,
		'<meta name="twitter:card" content="summary_large_image" />',
		`<meta name="twitter:title" content="${title}" />`,
		`<meta name="twitter:description" content="${description}" />`,
		`<meta name="twitter:image" content="${image}" />`,
		`<meta name="twitter:image:alt" content="${title}" />`,
	];
}
