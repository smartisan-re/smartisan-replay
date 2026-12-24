import icons from "../icons/icons.json" with { type: "json" };

interface ThirdPartyApp {
	name: string;
	icons: { filename: string; duplicated?: boolean; last_update_time?: string }[];
}

export const thirdPartyIcons = Object.entries(icons as Record<string, ThirdPartyApp>).map(
	([id, app]) => ({
		id,
		name: app.name,
		icons: app.icons.filter((icon) => !icon.duplicated),
	}),
);
