import systemIconManifestJson from "../../../../packages/icons/icons/os_icons.json";
import type { LauncherIconSources } from "./icons";

export interface LauncherApp extends LauncherIconSources {
	id: string;
	name: string;
	targetAppId?: LauncherTargetAppId;
}

export interface LauncherFolder {
	kind: "folder";
	id: string;
	name: string;
	children: LauncherApp[];
}

export type LauncherItem = LauncherApp | LauncherFolder;

export function isLauncherFolder(item: LauncherItem): item is LauncherFolder {
	return "kind" in item && item.kind === "folder";
}

export type LauncherTargetAppId =
	| "@sos/app-app-store"
	| "@sos/app-browser"
	| "@sos/app-calculator"
	| "@sos/app-clock"
	| "@sos/app-compass"
	| "@sos/app-note"
	| "@sos/app-security"
	| "@sos/app-settings";

interface SystemIconManifestEntry {
	readonly name: string;
	readonly icons: readonly { readonly filename: string }[];
}

interface SystemAppConfig {
	readonly packageId: string;
	readonly id: string;
	readonly name?: string;
	readonly iconFilename?: string;
	readonly targetAppId?: LauncherTargetAppId;
}

const systemIconManifest = systemIconManifestJson as Record<string, SystemIconManifestEntry>;

const systemIconModules = import.meta.glob<string>(
	"../../../../packages/icons/icons/os_icons/*.png",
	{ eager: true, import: "default", query: "?url" },
);

function basename(value: string) {
	return value.slice(value.lastIndexOf("/") + 1);
}

function buildIconUrlMap(modules: Readonly<Record<string, string>>) {
	return new Map(Object.entries(modules).map(([path, url]) => [basename(path), url]));
}

const systemIconUrls = buildIconUrlMap(systemIconModules);

function requiredIconUrl(urls: ReadonlyMap<string, string>, filename: string) {
	const url = urls.get(filename);
	if (!url) throw new RangeError(`Missing launcher icon asset ${filename}`);
	return url;
}

function createSystemApp(config: Readonly<SystemAppConfig>): LauncherApp {
	const manifestEntry = systemIconManifest[config.packageId];
	if (!manifestEntry)
		throw new RangeError(`Missing system icon manifest entry ${config.packageId}`);
	const filename = config.iconFilename ?? manifestEntry.icons[0]?.filename;
	if (!filename) throw new RangeError(`Missing primary system icon for ${config.packageId}`);

	return {
		id: config.id,
		name: config.name ?? manifestEntry.name,
		iconUrl: requiredIconUrl(systemIconUrls, filename),
		...(config.targetAppId === undefined ? {} : { targetAppId: config.targetAppId }),
	};
}

const scrollingAppConfigs = [
	{
		packageId: "com.smartisanos.appstore",
		id: "app-store",
		targetAppId: "@sos/app-app-store",
	},
	{ packageId: "com.android.gallery3d", id: "gallery" },
	{ packageId: "com.smartisanos.music", id: "music" },
	{
		packageId: "com.android.camera2",
		id: "camera",
		iconFilename: "com.android.camera2_jianguopro3.png",
	},
	{ packageId: "com.smartisanos.calendar", id: "calendar" },
	{
		packageId: "com.android.settings",
		id: "settings",
		targetAppId: "@sos/app-settings",
	},
	{
		packageId: "com.smartisanos.calculator",
		id: "calculator",
		targetAppId: "@sos/app-calculator",
	},
	{ packageId: "com.smartisanos.recorder", id: "recorder" },
	{ packageId: "com.android.email", id: "email" },
	{
		packageId: "com.smartisanos.clock",
		id: "clock",
		targetAppId: "@sos/app-clock",
	},
	{ packageId: "com.smartisanos.gamestore", id: "game-center" },
	{ packageId: "com.smartisanos.weather", id: "weather" },
	{ packageId: "com.smartisan.reader", id: "reader" },
	{ packageId: "com.smartisanos.ideapills", id: "idea-pills" },
	{ packageId: "com.smartisanos.cloudsync", id: "cloud-sync" },
	{ packageId: "com.smartisan.bbs", id: "smartisan-forum" },
	{ packageId: "com.smartisanos.wallet", id: "wallet" },
	{
		packageId: "com.smartisanos.security",
		id: "security",
		targetAppId: "@sos/app-security",
	},
	{ packageId: "com.smartisanos.filemanager", id: "file-manager" },
	{
		packageId: "com.smartisanos.notes",
		id: "notes",
		targetAppId: "@sos/app-note",
	},
	{ packageId: "com.smartisanos.quicksearch", id: "search" },
	{ packageId: "com.smartisanos.screenrecorder", id: "screen-recorder" },
	{
		packageId: "com.smartisanos.smartfolder.aoa",
		id: "handshaker",
		name: "HandShaker",
	},
	{ packageId: "com.smartisan.smartisanstore", id: "smartisan-store" },
	{ packageId: "com.smartisanos.videoplayerproject", id: "video-player" },
	{
		packageId: "com.smartisanos.compass",
		id: "compass",
		targetAppId: "@sos/app-compass",
	},
	{ packageId: "com.smartisanos.handinhand", id: "remote-assistance" },
	{ packageId: "com.smartisanos.writer", id: "writer-beta" },
] as const satisfies readonly SystemAppConfig[];

const dockAppConfigs = [
	{ packageId: "com.smartisanos.sidebar", id: "sidebar" },
	{ packageId: "com.android.contacts", id: "phone" },
	{ packageId: "com.android.mms", id: "messages" },
	{
		packageId: "com.smartisanos.browser",
		id: "dock-browser",
		targetAppId: "@sos/app-browser",
	},
] as const satisfies readonly SystemAppConfig[];

const selectedSystemPackageIds = new Set<string>(
	[...scrollingAppConfigs, ...dockAppConfigs].map(({ packageId }) => packageId),
);

const otherFolderChildren = Object.entries(systemIconManifest)
	.filter(([packageId]) => !selectedSystemPackageIds.has(packageId))
	.map(([packageId]) =>
		createSystemApp({
			packageId,
			id: `other-${packageId.replaceAll(".", "-")}`,
		}),
	);

export const launcherItems: readonly LauncherItem[] = [
	...scrollingAppConfigs.map(createSystemApp),
	{
		kind: "folder",
		id: "other-folder",
		name: "其他",
		children: otherFolderChildren,
	},
];

export function createLauncherPages(pageCapacity: number): readonly (readonly LauncherItem[])[] {
	if (!Number.isInteger(pageCapacity) || pageCapacity <= 0) {
		throw new RangeError(
			`Launcher page capacity must be a positive integer, received ${pageCapacity}`,
		);
	}

	const pages: LauncherItem[][] = [];
	for (let start = 0; start < launcherItems.length; start += pageCapacity) {
		pages.push(launcherItems.slice(start, start + pageCapacity));
	}
	return pages;
}

export const dockApps: readonly LauncherApp[] = dockAppConfigs.map(createSystemApp);
