import { render } from "solid-js/web";
import classes from "./index.module.scss";
import { SharePicturePreview, type SharePicturePreviewProps } from "./index";

async function waitForDecorationImages(paper: HTMLElement) {
	const urls = new Set<string>();
	function collectImages(value: string) {
		for (const match of value.matchAll(/url\("([^"]+)"\)/g)) urls.add(match[1]!);
	}

	collectImages(getComputedStyle(paper).borderImageSource);
	for (const figure of paper.querySelectorAll("figure")) {
		collectImages(getComputedStyle(figure).borderImageSource);
	}
	for (const quote of paper.querySelectorAll("blockquote")) {
		collectImages(getComputedStyle(quote, "::before").borderImageSource);
	}
	for (const task of paper.querySelectorAll("li[data-checked]")) {
		collectImages(getComputedStyle(task, "::before").backgroundImage);
	}

	await Promise.all(
		Array.from(urls, (url) => {
			const image = new Image();
			image.src = url;
			return image.decode();
		}),
	);
}

async function paintPaper(
	canvas: HTMLCanvasElement,
	ctx: CanvasRenderingContext2D,
	paper: HTMLElement,
) {
	let timeout: number | undefined;
	try {
		await new Promise<void>((resolve, reject) => {
			timeout = window.setTimeout(() => reject(new Error("Share picture paint timed out")), 5000);
			canvas.onpaint = () => {
				try {
					ctx.drawElementImage(paper, 0, 0, canvas.width, canvas.height);
					resolve();
				} catch (error) {
					reject(error);
				}
			};
			canvas.requestPaint();
		});
	} finally {
		window.clearTimeout(timeout);
		canvas.onpaint = null;
	}
}

async function capturePaper(paper: HTMLElement): Promise<Blob> {
	const bounds = paper.getBoundingClientRect();
	const width = Math.round(bounds.width);
	const height = Math.ceil(bounds.height);
	const canvas = document.createElement("canvas");
	try {
		canvas.setAttribute("content", "drawable");
		const ctx = canvas.getContext("2d");
		if (
			canvas.content === "drawable" &&
			typeof canvas.requestPaint === "function" &&
			typeof ctx?.drawElementImage === "function"
		) {
			await waitForDecorationImages(paper);
			canvas.width = width;
			canvas.height = height;
			paper.replaceWith(canvas);
			paper.setAttribute("drawable", "");
			canvas.append(paper);
			await paintPaper(canvas, ctx, paper);
			const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
			if (!blob) throw new Error("Could not encode the share picture as PNG");
			return blob;
		}
	} catch {
		// Continue with the DOM renderer if the native export fails.
	} finally {
		if (canvas.parentNode) {
			paper.removeAttribute("drawable");
			canvas.replaceWith(paper);
		}
	}

	const { domToBlob } = await import("modern-screenshot");
	return domToBlob(paper, { width, height, scale: 1 });
}

export async function downloadSharePicture(preview: SharePicturePreviewProps): Promise<void> {
	const host = document.createElement("div");
	host.className = classes.exportHost!;
	host.setAttribute("aria-hidden", "true");
	document.body.append(host);
	let dispose: (() => void) | undefined;
	try {
		dispose = render(() => <SharePicturePreview {...preview} />, host);
		const paper = host.firstElementChild as HTMLElement;
		// Force layout before waiting for fonts used by this document.
		paper.getBoundingClientRect();
		await Promise.all([
			...Array.from(paper.querySelectorAll("img"), (img) => img.decode()),
			document.fonts.ready,
		]);
		const blob = await capturePaper(paper);

		const link = document.createElement("a");
		const firstLine = paper.innerText.split(/\r?\n/, 1)[0]?.trim();
		link.download = (firstLine || "便签") + ".png";
		const url = URL.createObjectURL(blob);
		try {
			link.href = url;
			link.click();
		} finally {
			window.setTimeout(() => URL.revokeObjectURL(url), 0);
		}
	} finally {
		dispose?.();
		host.remove();
	}
}
