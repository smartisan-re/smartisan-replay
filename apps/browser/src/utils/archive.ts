import { archiveManifest, type ArchivePageMetadata } from "../../archive-pages/manifest";

const archiveSourceType = import.meta.env.VITE_APP_BROWSER_ARCHIVE_SOURCE ?? "r2";
const archiveBaseUrl =
	archiveSourceType === "local"
		? "/replay/archive"
		: import.meta.env.VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL;

if (!archiveBaseUrl) {
	console.warn("[ArchiveWeb] Missing archive base URL", {
		sourceType: archiveSourceType,
		envName: "VITE_APP_BROWSER_ARCHIVE_R2_BASE_URL",
	});
}

const archiveSource = archiveBaseUrl
	? `${archiveBaseUrl.replace(/\/$/, "")}/${archiveManifest.fileName}?v=${archiveManifest.version}`
	: "";

export type ArchivePage = ArchivePageMetadata & {
	source: string;
	size: number;
};

export const archivePages = archiveManifest.pages.map((page) => ({
	...page,
	source: archiveSource,
	size: archiveManifest.size,
})) as readonly ArchivePage[];

export type ArchivePageId = ArchivePage["id"];

export function getArchivePage(pageId: string): ArchivePage | undefined {
	return archivePages.find((page) => page.id === pageId);
}

export async function warnIfArchiveSizeMismatch(archivePage: ArchivePage): Promise<void> {
	if (!archivePage.source) {
		return;
	}

	try {
		const response = await fetch(archivePage.source, { method: "HEAD" });
		const contentLength = response.headers.get("content-length");
		const actualSize = contentLength ? Number(contentLength) : NaN;

		if (!response.ok || !Number.isFinite(actualSize) || actualSize !== archivePage.size) {
			console.warn("[ArchiveWeb] WACZ size check failed", {
				source: archivePage.source,
				expectedSize: archivePage.size,
				actualSize: Number.isFinite(actualSize) ? actualSize : null,
				status: response.status,
			});
		}
	} catch (error) {
		console.warn("[ArchiveWeb] WACZ size check failed", {
			source: archivePage.source,
			expectedSize: archivePage.size,
			error,
		});
	}
}
