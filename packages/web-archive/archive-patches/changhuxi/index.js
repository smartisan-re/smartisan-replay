import { installHumidifier } from "./humidifier.js";

// Injected scripts are not Wombat-rewritten; location is the replay URL.
const originalUrl = new URL(window.wbinfo.url);
if (
	(originalUrl.hostname === "changhuxi.com" || originalUrl.hostname === "www.changhuxi.com") &&
	/^\/humidifier(?:\/|$)/.test(originalUrl.pathname)
) {
	installHumidifier();
}
