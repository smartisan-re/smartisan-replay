import type { Icon } from "@sos/app-app-store/utils/icon-shared";

export type FlatIconCategory = "system" | "thirdParty";

/**
 * Module-level cache so navigation between routes (and re-visits) reuses
 * already-loaded data. On failure the cache slot is cleared so subsequent
 * calls re-attempt the import instead of returning a forever-rejecting promise.
 */
function memo<T>(loader: () => Promise<T>): () => Promise<T> {
	let pending: Promise<T> | undefined;
	return () => {
		if (!pending) {
			pending = loader().catch((err) => {
				pending = undefined;
				throw err;
			});
		}
		return pending;
	};
}

export const loadSystemIcons = memo(async (): Promise<Icon[]> => {
	const mod = await import("@sos/app-app-store/utils/icon-system");
	return mod.getSystemIconItems();
});

export const loadThirdPartyIcons = memo(async (): Promise<Icon[]> => {
	const mod = await import("@sos/app-app-store/utils/icon-third-party");
	return mod.getThirdPartyIconItems();
});

export const loadSystemCommonIconGroups = memo(async () => {
	const mod = await import("@sos/app-app-store/utils/icon-system-common");
	return mod.getSystemCommonIconItems();
});

const FLAT_LOADERS: Record<FlatIconCategory, () => Promise<Icon[]>> = {
	system: loadSystemIcons,
	thirdParty: loadThirdPartyIcons,
};

export function loadIcons(category: FlatIconCategory): Promise<Icon[]> {
	return FLAT_LOADERS[category]();
}

export async function findIcon(
	category: FlatIconCategory,
	name: string,
): Promise<Icon | undefined> {
	const list = await loadIcons(category);
	return list.find((icon) => icon.name === name);
}
