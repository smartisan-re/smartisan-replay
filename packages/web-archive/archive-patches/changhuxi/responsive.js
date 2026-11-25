export function installResponsive(runtime, deviceModule) {
	const mobile = matchMedia("(max-width: 736px)");
	const listeners = [];
	runtime.onModule(deviceModule, ({ a: DeviceMobileService }) => {
		DeviceMobileService.prototype.initDevice = () => mobile.matches;
	});
	runtime.onBootstrap(({ injector, zone, application, require }) => {
		const device = injector.get(require(deviceModule).a);
		const update = () => {
			zone.run(() => {
				device.isMobile = mobile.matches;
				// Render the new *ngIf branch before initializing its mobile navigation DOM.
				application.tick();
				for (const listener of listeners) listener(mobile.matches);
			});
		};
		mobile.addEventListener("change", update);
		// A resize may have happened while Angular was bootstrapping.
		if (device.isMobile !== mobile.matches) update();
	});

	function rewriteRules(rules) {
		for (const rule of rules) {
			if (rule instanceof CSSMediaRule) {
				// Skip the incomplete tablet layout: its narrowed containers let navigation
				// floats squeeze the product content. Keep the desktop's 1220px minimum.
				// Other layout queries follow viewport width, not physical screen width.
				// Keep DPR conditions: standalone ones select high-resolution images.
				const mediaText = rule.media.mediaText;
				const rewritten = mediaText
					.split(/,\s*/)
					.map((query) => {
						if (/\(min-width:\s*737px\)/.test(query) && /\(max-width:\s*1024px\)/.test(query)) {
							return "not all";
						}
						return query.includes("(max-width:")
							? query.replace(/\s+and\s+\(max-device-width:\s*[\d.]+px\)/g, "")
							: query;
					})
					.join(", ");
				if (rewritten !== mediaText) rule.media.mediaText = rewritten;
			}
			if ("cssRules" in rule) rewriteRules(rule.cssRules);
		}
	}
	function rewriteStyles(styles) {
		for (const style of styles) {
			if (style.sheet) rewriteRules(style.sheet.cssRules);
		}
	}
	rewriteStyles(document.head.querySelectorAll("style"));
	new MutationObserver((records) => {
		// Angular and style-loader insert styles directly into head and update their text.
		const styles = new Set();
		for (const { target, addedNodes } of records) {
			if (target instanceof HTMLStyleElement) styles.add(target);
			else if (target.parentElement instanceof HTMLStyleElement) styles.add(target.parentElement);
			for (const node of addedNodes) {
				if (node instanceof HTMLStyleElement) styles.add(node);
			}
		}
		rewriteStyles(styles);
	}).observe(document.head, {
		childList: true,
		subtree: true,
		characterData: true,
	});

	return { onChange: (listener) => listeners.push(listener) };
}
