export function supportsScreenCapture(): boolean {
	const canvas = document.createElement("canvas");
	canvas.setAttribute("content", "drawable");
	return (
		"moveBefore" in Element.prototype &&
		canvas.content === "drawable" &&
		"requestPaint" in canvas &&
		"clearElementGeometry" in canvas &&
		"drawElementImage" in CanvasRenderingContext2D.prototype &&
		"gpu" in navigator &&
		typeof GPUQueue !== "undefined" &&
		"drawElementImageToTexture" in GPUQueue.prototype
	);
}
