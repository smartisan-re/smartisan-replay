const iconModules = import.meta.glob<string>(
	[
		"./icons/*.png",
		"./icons_0.6.3/*.png",
		"./icons_0.9.2/*.png",
		"./icons_0.9.9.3/*.png",
		"./icons_t1-1.1.0-2014092818/*.png",
		"./icons_t1-1.3.2-2014123015/*.png",
		"./os_icons/*.png",
		"./os_common_icon/*.png",
	],
	{
		base: "../../../../packages/icons/icons",
		eager: true,
		import: "default",
		query: "?url",
	},
);

export function resolveIconUrl(logicalPath: string) {
	return iconModules[`./${logicalPath}`];
}
