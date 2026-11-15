import {
	assertLauncherThemeContract,
	MATERIAL_THEME_IDS,
	type LauncherTheme,
	type MaterialThemeId,
} from "./contract";
import { literaryBrownLauncherTheme } from "./LiteraryBrown";
import { literaryCyanLauncherTheme } from "./LiteraryCyan";
import { literaryGreenLauncherTheme } from "./LiteraryGreen";
import { literaryPinkLauncherTheme } from "./LiteraryPink";
import { literaryPurpleLauncherTheme } from "./LiteraryPurple";
import { literaryRedLauncherTheme } from "./LiteraryRed";
import { literaryWhiteLauncherTheme } from "./LiteraryWhite";
import { literaryYellowLauncherTheme } from "./LiteraryYellow";
import { aeroLauncherTheme } from "./smartisan_theme_aero";
import { bambooLauncherTheme } from "./smartisan_theme_bamboo";
import { blackLauncherTheme } from "./smartisan_theme_black";
import { blueLauncherTheme } from "./smartisan_theme_blue";
import { blueGreenLauncherTheme } from "./smartisan_theme_blue_green";
import { clayLauncherTheme } from "./smartisan_theme_clay";
import { cyanLauncherTheme } from "./smartisan_theme_cyan";
import { darkGrayLauncherTheme } from "./smartisan_theme_dark_gray";
import { darkWoodLauncherTheme } from "./smartisan_theme_dark_wood";
import { deepBlueLauncherTheme } from "./smartisan_theme_deep_blue";
import { fibreLauncherTheme } from "./smartisan_theme_fibre";
import { greenLauncherTheme } from "./smartisan_theme_green";
import { gridLauncherTheme } from "./smartisan_theme_grid";
import { indigoLauncherTheme } from "./smartisan_theme_indigo";
import { lakeLauncherTheme } from "./smartisan_theme_lake";
import { leafLauncherTheme } from "./smartisan_theme_leaf";
import { leatherLauncherTheme } from "./smartisan_theme_leather";
import { lightBlueLauncherTheme } from "./smartisan_theme_light_blue";
import { lightGoldLauncherTheme } from "./smartisan_theme_light_gold";
import { lightWoodLauncherTheme } from "./smartisan_theme_light_wood";
import { mistLauncherTheme } from "./smartisan_theme_mist";
import { orangeLauncherTheme } from "./smartisan_theme_orange";
import { purpleLauncherTheme } from "./smartisan_theme_purple";
import { ravenLauncherTheme } from "./smartisan_theme_raven";
import { redLauncherTheme } from "./smartisan_theme_red";
import { stripLauncherTheme } from "./smartisan_theme_strip";
import { wineRedLauncherTheme } from "./smartisan_theme_wine_red";
import { yellowLauncherTheme } from "./smartisan_theme_yellow";

export const DEFAULT_LAUNCHER_THEME_ID: MaterialThemeId = "smartisan_theme_light_blue";
export type MaterialLauncherTheme = Extract<LauncherTheme, { appearanceMode: "material" }>;

export interface LauncherThemeRegistry {
	readonly defaultTheme: MaterialLauncherTheme;
	readonly themes: readonly MaterialLauncherTheme[];
	resolve(id?: MaterialThemeId): MaterialLauncherTheme;
}

export function createLauncherThemeRegistry(
	themes: readonly LauncherTheme[],
	defaultThemeId: MaterialThemeId,
): LauncherThemeRegistry {
	const byId = new Map<MaterialThemeId, MaterialLauncherTheme>();
	for (const theme of themes) {
		if (theme.appearanceMode !== "material") {
			throw new RangeError(`Material theme registry cannot contain ${theme.id}`);
		}
		const materialTheme = theme;
		if (byId.has(materialTheme.id)) {
			throw new RangeError(`Duplicate launcher theme ${materialTheme.id}`);
		}
		assertLauncherThemeContract(materialTheme);
		byId.set(materialTheme.id, materialTheme);
	}
	const defaultTheme = byId.get(defaultThemeId);
	if (!defaultTheme) throw new RangeError(`Missing default launcher theme ${defaultThemeId}`);

	return {
		defaultTheme,
		themes: [...byId.values()],
		resolve(id = defaultThemeId) {
			const theme = byId.get(id);
			if (!theme) throw new RangeError(`Launcher theme ${id} is not registered`);
			return theme;
		},
	};
}

/**
 * `MATERIAL_THEME_IDS` is the single user-facing catalog order. Keeping this
 * lookup exhaustive lets TypeScript reject a newly declared id that was not
 * wired to a package without duplicating the order in the control panel.
 */
const materialThemesById = {
	smartisan_theme_black: blackLauncherTheme,
	smartisan_theme_light_blue: lightBlueLauncherTheme,
	smartisan_theme_aero: aeroLauncherTheme,
	smartisan_theme_mist: mistLauncherTheme,
	smartisan_theme_grid: gridLauncherTheme,
	smartisan_theme_leaf: leafLauncherTheme,
	smartisan_theme_lake: lakeLauncherTheme,
	smartisan_theme_bamboo: bambooLauncherTheme,
	smartisan_theme_raven: ravenLauncherTheme,
	smartisan_theme_dark_gray: darkGrayLauncherTheme,
	smartisan_theme_deep_blue: deepBlueLauncherTheme,
	smartisan_theme_light_gold: lightGoldLauncherTheme,
	smartisan_theme_wine_red: wineRedLauncherTheme,
	smartisan_theme_blue_green: blueGreenLauncherTheme,
	smartisan_theme_indigo: indigoLauncherTheme,
	smartisan_theme_leather: leatherLauncherTheme,
	smartisan_theme_dark_wood: darkWoodLauncherTheme,
	smartisan_theme_light_wood: lightWoodLauncherTheme,
	smartisan_theme_strip: stripLauncherTheme,
	smartisan_theme_red: redLauncherTheme,
	smartisan_theme_orange: orangeLauncherTheme,
	smartisan_theme_yellow: yellowLauncherTheme,
	smartisan_theme_green: greenLauncherTheme,
	smartisan_theme_cyan: cyanLauncherTheme,
	smartisan_theme_blue: blueLauncherTheme,
	smartisan_theme_purple: purpleLauncherTheme,
	smartisan_theme_clay: clayLauncherTheme,
	smartisan_theme_fibre: fibreLauncherTheme,
	LiteraryWhite: literaryWhiteLauncherTheme,
	LiteraryBrown: literaryBrownLauncherTheme,
	LiteraryRed: literaryRedLauncherTheme,
	LiteraryPink: literaryPinkLauncherTheme,
	LiteraryYellow: literaryYellowLauncherTheme,
	LiteraryGreen: literaryGreenLauncherTheme,
	LiteraryCyan: literaryCyanLauncherTheme,
	LiteraryPurple: literaryPurpleLauncherTheme,
} satisfies Record<MaterialThemeId, LauncherTheme>;

export const launcherThemeRegistry = createLauncherThemeRegistry(
	MATERIAL_THEME_IDS.map((id) => materialThemesById[id]),
	DEFAULT_LAUNCHER_THEME_ID,
);
