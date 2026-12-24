import { createArchivePages, type ArchivePage } from "@sos/web-archive";

const archiveSourceType = import.meta.env.VITE_APP_BROWSER_ARCHIVE_SOURCE ?? "r2";
const archiveBaseUrl =
	archiveSourceType === "local"
		? "/replay/web-archives"
		: import.meta.env.VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL;

if (!archiveBaseUrl) {
	console.warn("[ArchiveWeb] Missing archive base URL", {
		sourceType: archiveSourceType,
		envName: "VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL",
	});
}

export const archivePages = createArchivePages(archiveBaseUrl);

export function getArchivePage(pageId: string): ArchivePage | undefined {
	return archivePages.find((page) => page.id === pageId);
}
