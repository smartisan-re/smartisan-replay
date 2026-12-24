export const LAUNCHER_ICON_FAMILIES = ["dark", "light", "transparent"] as const;

export type LauncherIconFamily = (typeof LAUNCHER_ICON_FAMILIES)[number];
export const LAUNCHER_ICON_FAMILY_FALLBACKS = ["archive-default", "reject"] as const;
export type LauncherIconFamilyFallback = (typeof LAUNCHER_ICON_FAMILY_FALLBACKS)[number];

export type ResolvedLauncherIconFamily = LauncherIconFamily | "archive-default";

export interface ResolvedLauncherIconSource {
	readonly requestedFamily: LauncherIconFamily;
	readonly resolvedFamily: ResolvedLauncherIconFamily;
	readonly url: string;
}

/**
 * Original Launcher stores three rendered icon blobs per application. The
 * current icon archive usually contains only the pre-family application
 * bitmap. A theme must choose whether that `iconUrl` may be used to reconstruct
 * its requested family when the corresponding blob is unavailable; the
 * resolver never performs an unreported fallback. Rendering—not this pure
 * source resolver—owns that ordinary-shadow derivation.
 */
export interface LauncherIconSources {
	readonly iconUrl: string;
	readonly iconVariantUrls?: Readonly<Partial<Record<LauncherIconFamily, string>>>;
}

export function resolveLauncherIconSource(
	sources: Readonly<LauncherIconSources>,
	family: LauncherIconFamily,
	fallback: LauncherIconFamilyFallback,
): ResolvedLauncherIconSource {
	const familyUrl = sources.iconVariantUrls?.[family];
	if (familyUrl) return { requestedFamily: family, resolvedFamily: family, url: familyUrl };
	if (fallback === "reject") {
		throw new RangeError(`Missing launcher icon family ${family}`);
	}
	return {
		requestedFamily: family,
		resolvedFamily: "archive-default",
		url: sources.iconUrl,
	};
}
