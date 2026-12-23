import { installNavigation } from "../angular/navigation.js";
import { installResponsive } from "../angular/responsive.js";
import { createRuntime } from "../angular/runtime.js";
import { installHumidifier } from "./humidifier.js";

// Both purifier bundles (app.76cd780725ae2d2d452b and app.c98ee91a57f7b98d2313)
// share the same module IDs. Only the entry and root differ in the humidifier.
const purifier = { entry: 712, rootModule: 713 };
const products = new Map([
	["air-purifier", purifier],
	["air-purifier2", purifier],
	["humidifier", { entry: 709, rootModule: 710, install: installHumidifier }],
]);

// Injected scripts are not Wombat-rewritten; location is the replay URL.
const originalUrl = new URL(window.wbinfo.url);
if (originalUrl.hostname === "changhuxi.com" || originalUrl.hostname === "www.changhuxi.com") {
	const product = products.get(originalUrl.pathname.split("/")[1]);
	if (product) {
		const runtime = createRuntime({
			entry: product.entry,
			rootModule: product.rootModule,
			core: 2,
			platform: 63,
			platformFactory: "j",
		});
		const responsive = installResponsive(runtime, 47, (DeviceMobileService, mobile) => {
			DeviceMobileService.prototype.initDevice = () => mobile.matches;
		});
		installNavigation(runtime, responsive, { header: 162, jquery: 21 });
		product.install?.(runtime);
	}
}
