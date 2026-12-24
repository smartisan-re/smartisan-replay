(() => {
	// Injected after Wombat, before the archived scripts. Resolve replay URLs back
	// to their originals; the host app's origin is shared by every archived site.
	const wombat = window.WB_wombat_location.wombat;
	const siteHostname = new URL(window.wbinfo.url).hostname.replace(/^www\./, "");

	function allowsNavigation(url) {
		const destination = new URL(
			wombat.extractOriginalURL(url),
			wombat.extractOriginalURL(document.baseURI),
		);
		// Keep script-only controls working; direct location changes are outside
		// this interaction restriction, which is not a security boundary.
		if (destination.protocol === "javascript:") return true;
		return (
			(destination.protocol === "http:" || destination.protocol === "https:") &&
			destination.hostname.replace(/^www\./, "") === siteHostname
		);
	}

	function blockNavigation(event) {
		event.preventDefault();
		event.stopImmediatePropagation();
	}

	function onLinkClick(event) {
		const link = event
			.composedPath()
			.find((node) => node instanceof Element && node.matches("a[href], area[href]"));
		if (!link) return;
		// Wombat reports a null link.origin for local blob downloads.
		if (event.type === "click" && link.hasAttribute("download")) {
			const url = new URL(link.href);
			if (url.protocol === "blob:" && url.origin === location.origin) return;
		}
		if (!allowsNavigation(link.href)) blockNavigation(event);
	}

	window.addEventListener("click", onLinkClick, true);
	window.addEventListener("auxclick", onLinkClick, true);
	window.addEventListener(
		"submit",
		(event) => {
			const action = event.submitter?.hasAttribute("formaction")
				? event.submitter.formAction
				: event.target.action;
			if (!allowsNavigation(action)) blockNavigation(event);
		},
		true,
	);

	// form.submit() does not dispatch a submit event; requestSubmit() does.
	const submit = HTMLFormElement.prototype.submit;
	HTMLFormElement.prototype.submit = function () {
		if (allowsNavigation(this.action)) return submit.call(this);
	};

	const open = window.open;
	window.open = function (url, ...args) {
		if (url && !allowsNavigation(url)) return null;
		return open.call(this, url, ...args);
	};
	Window.prototype.open = window.open;
})();
