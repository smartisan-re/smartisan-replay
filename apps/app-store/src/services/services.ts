import { query } from "@solidjs/router";
import type { CommunityAppsMetadata } from "@sos/app-app-store/community-apps/types.ts";
import type { Icon } from "@sos/app-app-store/utils/icon-shared";

export namespace GetSystemIcons {
	export type ResponseType = Icon[];
}

export const GetSystemIcons = {
	Query: query(async (): Promise<GetSystemIcons.ResponseType> => {
		const mod = await import("@sos/app-app-store/utils/icon-system");
		return mod.getSystemIconItems();
	}, "icons:system"),
};

export namespace GetThirdPartyIcons {
	export type ResponseType = Icon[];
}

export const GetThirdPartyIcons = {
	Query: query(async (): Promise<GetThirdPartyIcons.ResponseType> => {
		const mod = await import("@sos/app-app-store/utils/icon-third-party");
		return mod.getThirdPartyIconItems();
	}, "icons:thirdParty"),
};

export namespace GetSystemCommonIconGroups {
	export type ResponseType = Awaited<
		ReturnType<
			typeof import("@sos/app-app-store/utils/icon-system-common").getSystemCommonIconItems
		>
	>;
}

export const GetSystemCommonIconGroups = {
	Query: query(async (): Promise<GetSystemCommonIconGroups.ResponseType> => {
		const mod = await import("@sos/app-app-store/utils/icon-system-common");
		return mod.getSystemCommonIconItems();
	}, "icons:systemCommon"),
};

export namespace FindIcon {
	export type RequestType = { category: "system" | "thirdParty" | "systemCommon"; id: string };
	export type ResponseType = Icon | undefined;
}

export const FindIcon = {
	Query: query(async ({ category, id }: FindIcon.RequestType): Promise<FindIcon.ResponseType> => {
		if (category === "systemCommon") {
			const groups = await GetSystemCommonIconGroups.Query();
			return groups.flatMap((group) => group.icons).find((icon) => icon.id === id);
		}
		const list =
			category === "system" ? await GetSystemIcons.Query() : await GetThirdPartyIcons.Query();
		return list.find((icon) => icon.name === id);
	}, "icons:find"),
};

export namespace GetCommunityApp {
	export type RequestType = { id: string };
	export type ResponseType = CommunityAppsMetadata | undefined;
}

export const GetCommunityApp = {
	Query: query(
		async ({ id }: GetCommunityApp.RequestType): Promise<GetCommunityApp.ResponseType> => {
			const mod = await import("@sos/app-app-store/community-apps");
			return Object.values(mod.CommunityApps as Record<string, CommunityAppsMetadata>).find(
				(app) => app.id === id,
			);
		},
		"communityApps:get",
	),
};
