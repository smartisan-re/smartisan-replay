import { createMask, getPosterColor } from "./piaoliang-mask.js";

// The original 990 × 1620 image includes the frame, which the desktop preview clips.
function drawFrame(ctx) {
	const { width, height } = ctx.canvas;
	let inset = 0;
	function stroke(size, color) {
		const offset = inset + size / 2;
		ctx.strokeStyle = color;
		ctx.lineWidth = size;
		ctx.strokeRect(offset, offset, width - offset * 2, height - offset * 2);
		inset += size;
	}
	stroke(2, "#efefed");
	stroke(25, "#fcfcfa");
	stroke(2, "#d9d9d7");
	return inset;
}

// The name stays in place. Each nonempty description moves the title up by one line.
const nameY = 1346;
const lineHeight = 45;
const fontSize = 37;
const textGap = fontSize / 4;
const pronouns = { 1: "他", 2: "她", 3: "它" };

// Break only at Han/ASCII letter or digit boundaries, leaving punctuation and spaces intact.
const textBoundary = /\p{Script=Han}(?=[A-Za-z0-9])|[A-Za-z0-9](?=\p{Script=Han})/gu;

function drawLine(ctx, text, y, prefix = "") {
	let x = 66;
	if (prefix) {
		ctx.fillText(prefix, x, y);
		x += ctx.measureText(prefix).width;
		if (!/^\s/.test(text)) x += textGap;
	}

	let start = 0;
	for (const match of text.matchAll(textBoundary)) {
		const end = match.index + match[0].length;
		const part = text.slice(start, end);
		ctx.fillText(part, x, y);
		x += ctx.measureText(part).width + textGap;
		start = end;
	}
	ctx.fillText(text.slice(start), x, y);
}

export async function renderPoster(params, photo, crop) {
	const descriptions = params.getAll("word[]").filter(Boolean);
	const identity = params.get("identity");
	const gender = params.get("gender");
	const color = getPosterColor(params.get("color"));
	const contentY = nameY - descriptions.length * lineHeight;
	const mask = new Image();
	mask.src = createMask(color, contentY - 152);
	await mask.decode();

	const canvas = document.createElement("canvas");
	canvas.width = 990;
	canvas.height = 1620;
	const ctx = canvas.getContext("2d");
	if (crop) {
		ctx.drawImage(
			photo,
			crop.x,
			crop.y,
			crop.width,
			crop.height,
			0,
			0,
			canvas.width,
			canvas.height,
		);
	} else {
		ctx.drawImage(photo, 0, 0, canvas.width, canvas.height);
	}

	// Match the original editor's grayscale conversion on the selected crop.
	const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
	const { data } = pixels;
	for (let i = 0; i < data.length; i += 4) {
		const gray = Math.round(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
		data[i] = data[i + 1] = data[i + 2] = gray;
	}
	ctx.putImageData(pixels, 0, 0);

	// Keep the photo at the editor's crop ratio. Only the artwork fits the inner frame.
	const frame = drawFrame(ctx);
	ctx.translate(frame, frame);
	ctx.scale(
		(canvas.width - frame * 2) / mask.naturalWidth,
		(canvas.height - frame * 2) / mask.naturalHeight,
	);
	ctx.drawImage(mask, 0, 0);

	ctx.fillStyle = color;
	ctx.font = `600 ${fontSize}px sans-serif`;
	ctx.textBaseline = "top";
	descriptions.forEach((line, index) => drawLine(ctx, line, contentY + index * lineHeight));
	if (identity.trim()) drawLine(ctx, identity, nameY, `${pronouns[gender]}的名字叫`);
	return canvas;
}
