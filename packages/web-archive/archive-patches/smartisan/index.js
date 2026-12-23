import { installAngularJS } from "./angularjs.js";
import { installNuxt } from "./nuxt.js";
import { installProduct } from "./product.js";

// Webpack module IDs are specific to each archived pair of bundles.
const products = new Map([
	// /m1/commons.5c1d55dc068786e56605.bundle.js and /m1/app.333064fca2a3a3032467.bundle.js
	["m1", { entry: 667, platform: 66, rootModule: 391, device: 48, header: 186, footer: 184 }],
	// /jianguopro/commons.ae2f8be1fbcd5d7576d4.bundle.js and /jianguopro/app.19bfe890f95c5d0bc176.bundle.js
	[
		"jianguopro",
		{ entry: 674, platform: 64, rootModule: 400, device: 47, header: 190, footer: 188 },
	],
	// /jianguopro2/commons.fe50d79d5c82a9841008.bundle.js and /jianguopro2/app.42d8b37120be9ab5e421.bundle.js
	[
		"jianguopro2",
		{ entry: 671, platform: 64, rootModule: 402, device: 47, header: 192, footer: 190 },
	],
	// /u3/commons.dd739a318be225c51ab0.bundle.js and /u3/app.ebeeb1dd392a4edeab20.bundle.js
	["u3", { entry: 675, platform: 64, rootModule: 399, device: 47, header: 192, footer: 190 }],
	// /r1/commons.7e1888e2232ba2c92e49.bundle.js and /r1/app.ed2720058a0613d3de58.bundle.js
	["r1", { entry: 674, platform: 58, rootModule: 402, device: 47, header: 190, footer: 188 }],
	// /tnt/commons.bc6a4c2c8ef5c33f024e.bundle.js and /tnt/app.0195b6d595ba4a97ca52.bundle.js
	["tnt", { entry: 669, platform: 64, rootModule: 399, device: 47, header: 189, footer: 187 }],
	// /jianguopro2s/commons.703223d845b3c94d9e85.bundle.js and /jianguopro2s/app.c7cc548ff50eadd17b06.bundle.js
	[
		"jianguopro2s",
		{ entry: 676, platform: 58, rootModule: 404, device: 47, header: 190, footer: 188 },
	],
	// /traveller/commons.09f3fe7a05380b832b86.bundle.js and /traveller/app.d5b28f779f2ea8fa6970.bundle.js
	[
		"traveller",
		{ entry: 673, platform: 58, rootModule: 404, device: 46, header: 189, footer: 187 },
	],
	// /aviator/commons.3acab0b6edcbfc271aa5.bundle.js and /aviator/app.b37e601188b7e5c170a6.bundle.js
	["aviator", { entry: 670, platform: 58, rootModule: 403, device: 46, header: 189, footer: 187 }],
	// /os/commons.ad603d0875d8c931367a.bundle.js and /os/app.6762d4a8268bfeb1900c.bundle.js
	[
		"os",
		{ entry: 670, platform: 64, rootModule: 388, device: 47, header: 185, footer: 183, jquery: 22 },
	],
	// /support/commons.9e5359821a55bed4308c.bundle.js and /support/app.b40d6c96c0a32536a6b4.bundle.js
	[
		"support",
		{
			entry: 826,
			platform: 57,
			platformFactory: "k",
			rootModule: 827,
			device: 56,
			header: 211,
			footer: 208,
			jquery: 25,
		},
	],
	// /apps/commons.2655d042f4281b517f7a.bundle.js and /apps/app.2c0815cf1a76c6df229b.bundle.js
	[
		"apps",
		{
			entry: 684,
			core: 1,
			platform: 61,
			rootModule: 409,
			device: 64,
			header: 199,
			footer: 198,
			jquery: 25,
			mobileCopies: [[188, "deviceMobileService"]],
		},
	],
	// /events/commons.c8571ec5f0804b9fd554.bundle.js and /events/app.473ec8063d21a4638d19.bundle.js
	// The lottery component is in /events/4.fc3af7ea3def50f7e1ea.chunk.js.
	[
		"events",
		{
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
				[986, "deviceService"],
			],
		},
	],
	// /service/commons.de4d536fe1878b7ea1c3.bundle.js and /service/app.9b40a28ed78eaa49f3e1.bundle.js
	["service", { entry: 665, platform: 47, rootModule: 391, device: 58, desktopOnly: true }],
]);

const originalUrl = new URL(window.wbinfo.url);
if (originalUrl.hostname === "smartisan.com" || originalUrl.hostname === "www.smartisan.com") {
	const product = originalUrl.pathname.split("/")[1];
	const modules = products.get(product);
	if (modules) installProduct(modules);
	else if (["t1", "t2", "jianguo"].includes(product)) installAngularJS(product);
	else if (["r2", "tnt-go", "jianguopro3"].includes(product)) installNuxt(product);
}
