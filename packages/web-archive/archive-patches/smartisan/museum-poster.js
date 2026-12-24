// Background, logo, heading and the original @2x artwork. Orange uses the
// editor's palette; the other six were matched against published posters.
const colors = {
	red: ["#fed3d2", "#f7adad", "#efaeac", "red_e19bf17306"],
	orange: ["#ffdab7", "#ecbe93", "#ecbe93", "orange_903e5b9999"],
	yellow: ["#faf0d2", "#f3d680", "#f3d780", "yellow_c354e177fa"],
	green: ["#ecf2d2", "#d6e58a", "#d6e48b", "green_79b25fb565"],
	cyan: ["#caf0f6", "#aee1de", "#97d2f0", "cyan_dd4b8b00d5"],
	blue: ["#d9e4ff", "#b4c6f6", "#b3c7f6", "blue_c74d510a12"],
	purple: ["#e1d4f2", "#c6aae8", "#c1a9e7", "purple_f11e9508b0"],
};

async function artwork(file) {
	const image = new Image();
	image.src = "https://static.smartisanos.cn/special/img/jianguofeeling/" + file;
	await image.decode();
	return image;
}

function tint(image, width, height, color) {
	const canvas = document.createElement("canvas");
	canvas.width = width;
	canvas.height = height;
	const ctx = canvas.getContext("2d");
	ctx.drawImage(image, 0, 0);
	ctx.globalCompositeOperation = "source-in";
	ctx.fillStyle = color;
	ctx.fillRect(0, 0, width, height);
	return canvas;
}

const fontSize = 27.6;
const bodyFont = `300 ${fontSize}px "Smartisan Compact CNS"`;
const textBoundary = /\p{Script=Han}[A-Za-z0-9]|[A-Za-z0-9]\p{Script=Han}/u;

// Published lines contain up to 20 full-width characters plus Latin text.
// Keep typed spaces at line breaks, but never carry automatic spacing across lines.
function wrap(ctx, text) {
	const lines = [];
	for (const paragraph of text.split("\n")) {
		let line = [];
		let previous = "";
		let count = 0;
		let width = 0;
		for (const char of paragraph) {
			const gap = textBoundary.test(previous + char) ? fontSize / 4 : 0;
			const advance = char === " " ? 7 : ctx.measureText(char).width;
			if (count === 20 || width + gap + advance > 600) {
				lines.push(line);
				line = [];
				count = 0;
				width = 0;
			} else {
				width += gap;
			}
			if (char !== " ") {
				if (!line.length || gap || previous === " ") line.push({ x: width, text: "" });
				line[line.length - 1].text += char;
			}
			previous = char;
			width += advance;
			if (char.charCodeAt(0) > 127) count++;
		}
		lines.push(line);
	}
	return lines;
}

export async function renderMuseumPoster({ cClass, name }, text) {
	const [background, logoColor, heading, shell] = colors[cClass];
	// The project font belongs to the desktop document, not the replay iframe.
	const host = window.top.document;
	const canvas = host.createElement("canvas");
	canvas.width = 720;
	canvas.height = 1280;
	const ctx = canvas.getContext("2d");
	const title = name + "心情";
	const [phone, logo, stamp] = await Promise.all([
		artwork("write-shell-" + shell + "@2x.png"),
		artwork("logo_2cfec4f531@2x.png"),
		artwork("mobile/title-top_46ad1c76b6.png"),
		host.fonts.load(bodyFont, title + text),
	]);

	ctx.fillStyle = "#fff";
	ctx.fillRect(0, 0, 720, 1280);
	ctx.save();
	ctx.beginPath();
	ctx.rect(0, 0, 720, 681);
	ctx.clip();
	ctx.fillStyle = background;
	ctx.fillRect(0, 0, 720, 681);
	const mark = tint(logo, 66, 66, logoColor);
	// The header logo is translucent; two passes match the poster opacity.
	ctx.drawImage(mark, 36, 37);
	ctx.drawImage(mark, 36, 37);
	ctx.imageSmoothingQuality = "high";
	ctx.drawImage(phone, 150, 125, 420, Math.round((phone.height * 420) / phone.width));
	ctx.restore();

	ctx.fillStyle = "#f6f6f6";
	ctx.fillRect(81, 732, 562, 1);
	ctx.fillRect(81, 798, 562, 1);
	ctx.fillStyle = heading;
	ctx.beginPath();
	ctx.arc(60, 765, 7.6, 0, Math.PI * 2);
	ctx.fill();
	ctx.font = '300 25.6px "Smartisan Compact CNS"';
	ctx.letterSpacing = "1.15px";
	ctx.fillText(title, 79, 773);

	ctx.font = bodyFont;
	ctx.letterSpacing = "0.4px";
	ctx.fillStyle = "#666";
	const lines = wrap(ctx, text);
	if (lines.length > 7) return;
	const lineHeight = lines.length === 7 ? 35 : lines.length === 6 ? 42 : 50;
	for (const [index, line] of lines.entries()) {
		for (const part of line) {
			ctx.fillText(part.text, 80 + part.x, 850 + index * lineHeight);
		}
	}

	ctx.fillStyle = "#aaa";
	ctx.font = '400 20.7px "Songti SC", serif';
	ctx.letterSpacing = "0.55px";
	ctx.fillText("记录你生活里永不褪色的时光，即刻登录", 78, 1182);
	ctx.fillText("t.tt，分享心情故事，一元得坚果背壳", 78, 1217);
	ctx.drawImage(tint(stamp, 108, 130, "#737373"), 549, 1099, 101, 123);
	return new Promise((resolve) => canvas.toBlob(resolve));
}
