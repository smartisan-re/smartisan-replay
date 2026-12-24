import title from "./piaoliang-title.svg?raw";

// Sampled from the posters, not the lighter color picker. Keep the original
// swatch for colors without a clear reference.
const posterColors = {
	1: "#fd393a",
	2: "#ff9337",
	4: "#c7f748",
	6: "#87adfd",
	7: "#b386fd",
};

export function getPosterColor(id) {
	if (posterColors[id]) return posterColors[id];
	const swatch = document.querySelector(".colors input:checked + b");
	return getComputedStyle(swatch, "::before").backgroundColor;
}

export function createMask(color, titleY, body = "") {
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="924" height="1512" viewBox="0 0 924 1512" color="${color}" fill="currentColor">
		<defs>
			<linearGradient id="shade" gradientUnits="userSpaceOnUse" x2="0" y1="350" y2="1150">
				<stop offset="0" stop-opacity="0" />
				<stop offset="1" stop-opacity=".8" />
			</linearGradient>
			<pattern id="stripes" width="9" height="1" patternUnits="userSpaceOnUse">
				<rect width="9" height="1" />
				<rect width="1" height="1" fill="black" opacity=".15" />
			</pattern>
		</defs>
		<rect width="924" height="1512" fill="url(#shade)" />
		<circle cx="112" cy="112" r="48" fill="url(#stripes)" />
		<svg x="66" y="${titleY}" width="792" height="128">${title}</svg>
		${body}
		<text x="66" y="1450" font-family="sans-serif" font-size="22" opacity=".6"
			textLength="584" lengthAdjust="spacingAndGlyphs">到 piaoliang.smartisan.com 写出你心中漂亮的实力派</text>
	</svg>`;
	return "data:image/svg+xml," + encodeURIComponent(svg);
}

// Match the original 99:162 crop and keep the six placeholder bars for every preview.
export function createPreviewMask(colorId) {
	return createMask(
		getPosterColor(colorId),
		988,
		`<path d="M66 1156h372 M66 1202h432 M66 1248h300 M66 1294h480 M66 1340h372 M66 1386h336"
			stroke="currentColor" stroke-width="22" opacity=".6" />`,
	);
}
