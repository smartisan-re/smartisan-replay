const { pathname } = new URL(window.wbinfo.url);

if (pathname === "/special/may.html") {
	// Only the inline device check needs a mobile UA to avoid the redirect to guide.html.
	const userAgent = navigator.userAgent;
	Object.defineProperty(navigator, "userAgent", {
		configurable: true,
		get() {
			delete navigator.userAgent;
			return userAgent + " Android";
		},
	});

	// Wombat resets sessionStorage on navigation. A fragment carries the result
	// without changing the URL that ReplayWeb.page looks up in the archive.
	const replayLocation = window.WB_wombat_location;
	const { set } = Object.getOwnPropertyDescriptor(replayLocation, "href");
	Object.defineProperty(replayLocation, "href", {
		set(href) {
			if (href === "may-share.html") href += `#type=${sessionStorage.getItem("evaluate_type")}`;
			set.call(this, href);
		},
	});

	document.addEventListener("DOMContentLoaded", async () => {
		const $ = window.jQuery;
		const content = $(".content");

		// The campaign calls pageScroll on jQuery ready. Replace just that plugin
		// before initialization, without running the survey or jQuery a second time.
		$.holdReady(true);
		try {
			await installPageScroll();
		} finally {
			$.holdReady(false);
		}

		document.addEventListener("wheel", (event) => {
			if (event.ctrlKey || !event.deltaY) return;
			content.trigger(event.deltaY > 0 ? "swipeUp" : "swipeDown");
		});
		document.addEventListener("keydown", (event) => {
			if (["ArrowDown", "PageDown", " "].includes(event.key)) content.trigger("swipeUp");
			if (["ArrowUp", "PageUp"].includes(event.key)) content.trigger("swipeDown");
		});
	});
} else if (pathname === "/special/may-share.html") {
	const type = new URLSearchParams(window.location.hash.slice(1)).get("type");
	if (type) sessionStorage.setItem("evaluate_type", type);

	document.addEventListener("DOMContentLoaded", () => {
		// Only result 8 declares the link. Expose the same target on the other
		// results so navigation.js can block the click before the site's handler.
		for (const link of document.querySelectorAll("a.remark-more:not([href])")) {
			link.href = "http://t.tt";
		}
	});
}

async function installPageScroll() {
	const response = await fetch(document.querySelector('script[src*="/special/js/may_"]').src);
	const source = await response.text();
	const start = source.indexOf("(function($) {");
	const end = "}(window.jQuery));";
	const script = document.createElement("script");
	script.textContent = source
		.slice(start, source.indexOf(end, start) + end.length)
		// Ignore a swipe toward page 0 before doScroll locks the next gesture.
		.replace("if (isRunning) {", "if (isRunning || (endIndex === 1 && delta > 0)) {")
		// scrollBack skips long drags, and touchend reuses the previous displacement.
		.replace("function touchcancel(event) {", "$& endX = endY = 0;")
		// Keep the page origin in vh and only the finger movement in px. Calling
		// page.resize() cancels the transitionend that unlocks the survey.
		.replace("element.section.height(windowHeight);", 'element.section.css("height", "100vh");')
		.replace(
			"endTop = ((endIndex - 1) * windowHeight) * -1;",
			'endTop = (1 - endIndex) * 100 + "vh";',
		)
		.replace(
			"var pos = -endY / 2 + endTop;",
			'var pos = "calc(" + endTop + " - " + endY / 2 + "px)";',
		)
		.replace("top = top + 'px';", "")
		.replace(
			"function touchstart(event) {",
			"function touchstart(event) { windowHeight = $(window).height(); positionXY = windowHeight * 0.25;",
		);
	document.body.append(script);
	script.remove();
}
