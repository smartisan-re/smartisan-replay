// The 2014 site replaces data-at2x images on render and resize. Only the
// original 1x URLs were recovered. Patch Retina before the OS template renders.
document.addEventListener(
	"load",
	({ target }) => {
		if (
			target instanceof HTMLScriptElement &&
			target.src.endsWith("/asset1412851912406/js/main.js")
		) {
			window.Retina.prototype.isRetina = () => false;
		}
	},
	true,
);
