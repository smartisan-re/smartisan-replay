export default import.meta.glob<string>(
	[
		"../icons/icons/*.png",
		"../icons/icons_0.6.3/*.png",
		"../icons/icons_0.9.2/*.png",
		"../icons/icons_0.9.9.3/*.png",
		"../icons/icons_t1-1.1.0-2014092818/*.png",
		"../icons/icons_t1-1.3.2-2014123015/*.png",
		"../icons/os_icons/*.png",
		"../icons/os_common_icon/*.png",
	],
	{ eager: true, import: "default", query: "?url" },
);
