import { rewriteMediaQueries } from "../media-queries.js";

export function installResponsive(runtime, deviceModule, configureDevice) {
	const mobile = matchMedia("(max-width: 736px)");
	const listeners = [];
	runtime.onModule(deviceModule, ({ a: DeviceMobileService }) => {
		configureDevice(DeviceMobileService, mobile);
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

	function rewriteStyles(styles) {
		for (const style of styles) {
			if (style.sheet) rewriteMediaQueries(style.sheet.cssRules);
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
