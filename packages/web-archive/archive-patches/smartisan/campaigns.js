import "./may.js";
import { onAngularReady } from "./angularjs.js";
import { installProduct } from "./product.js";
import { installSpecial } from "./special.js";

const { pathname } = new URL(window.wbinfo.url);
if (pathname === "/special/") {
	onAngularReady(installSpecial);
} else if (pathname.startsWith("/events/")) {
	// /events/commons.c8571ec5f0804b9fd554.bundle.js and /events/app.473ec8063d21a4638d19.bundle.js
	installProduct({
		entry: 529,
		platform: 39,
		rootModule: 314,
		device: 50,
		header: 151,
		footer: 150,
		jquery: 21,
		desktopFooter: true,
		mobileCopies: [
			[222, "deviceService"],
			[986, "deviceService"], // lottery-20180131: 4.fc3af7ea3def50f7e1ea.chunk.js
			[987, "deviceService"], // lottery-925: 3.d6f67e03b465948aa305.chunk.js
			// sale-1225: 0.3c427390c798547951cd.chunk.js
			[993, "mobileService"],
			[978, "mobileService"], // Christmas gifts
			// sale-0101: 1.e3612750f5c86a19c2c6.chunk.js
			[991, "mobileService"],
			[980, "mobileService"], // Red envelopes
			// sale-0117: 2.bf450523a77f0a4ed024.chunk.js
			[992, "mobileService"],
			[979, "mobileService"], // Coupons
			[981, "mobileService"], // Flash sale
		],
	});
}
