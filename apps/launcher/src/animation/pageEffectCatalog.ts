/** Values stored by the original launcher in Settings.Global.launcher_page_animation. */
export const PAGE_EFFECT_CATALOG = [
	{ id: "default", originalValue: 0, name: "默认动画", originalAvailability: "available" },
	{ id: "rotate-icon", originalValue: 1, name: "图标翻转", originalAvailability: "retired" },
	{ id: "split-icon", originalValue: 2, name: "图标拆开", originalAvailability: "retired" },
	{ id: "rotate-page", originalValue: 3, name: "立体翻转", originalAvailability: "available" },
	{ id: "louver", originalValue: 4, name: "百叶窗", originalAvailability: "available" },
	{ id: "gather-icon", originalValue: 5, name: "图标聚合", originalAvailability: "retired" },
	{ id: "switch-card", originalValue: 6, name: "切牌", originalAvailability: "available" },
] as const;

export type PageEffectDefinition = (typeof PAGE_EFFECT_CATALOG)[number];
export type PageEffectId = PageEffectDefinition["id"];
export type PageEffectAvailability = PageEffectDefinition["originalAvailability"];
