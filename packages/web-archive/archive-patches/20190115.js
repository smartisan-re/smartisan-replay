const { hostname, pathname } = new URL(window.wbinfo.url);

if (hostname === "20190115.t.tt") {
	// The entry script omits the trailing slash present in the only archived target.
	const replayLocation = window.WB_wombat_location;
	const { set } = Object.getOwnPropertyDescriptor(replayLocation, "href");
	Object.defineProperty(replayLocation, "href", {
		set(href) {
			set.call(this, href.replace("/download?", "/download/?"));
		},
	});
} else if (pathname === "/download/") {
	document.addEventListener("DOMContentLoaded", () => {
		// The original CSS checks the device, but Vue checks the viewport only on mount.
		const styles = document.querySelector('link[href*="bulletmessage.wang/styles_"]');
		for (const rule of styles.sheet.cssRules) {
			if (rule instanceof CSSMediaRule) {
				rule.media.mediaText = rule.media.mediaText.replaceAll("-device-width", "-width");
			}
		}

		const mobile = matchMedia("(max-width: 750px)");
		function updateLayout() {
			document.body.classList.toggle("download-mobile-body", mobile.matches);
			document.body.classList.toggle("download-pc-body", !mobile.matches);
		}
		mobile.addEventListener("change", updateLayout);
		updateLayout();
	});

	// Only the download page was archived. Some downloads use Vue clicks without href.
	function blockLink(event) {
		if (!event.target.closest("a")) return;
		event.preventDefault();
		event.stopImmediatePropagation();
	}
	window.addEventListener("click", blockLink, true);
	window.addEventListener("auxclick", blockLink, true);
}
