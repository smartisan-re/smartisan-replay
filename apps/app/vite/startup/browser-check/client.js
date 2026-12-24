/* global fallbackHtml */
function isBrowserSupported() {
	return (
		"noModule" in document.createElement("script") &&
		window.CSS &&
		CSS.supports &&
		CSS.supports("display", "grid") &&
		CSS.supports("inset", "0") &&
		CSS.supports("inset-inline", "0") &&
		CSS.supports("selector(:not([inert] *))") &&
		window.ResizeObserver &&
		window.queueMicrotask &&
		window.WeakRef &&
		Array.prototype.flatMap &&
		HTMLImageElement.prototype.decode
	);
}

if (!isBrowserSupported()) {
	document.querySelector(".bootScreen").outerHTML = fallbackHtml;
}
