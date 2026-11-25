import { archiveManifests, type ArchivePageMetadata } from "./manifest";

export type ArchivePage = ArchivePageMetadata & {
	source: string;
	config: string;
};

export function createArchivePages(archiveBaseUrl: string | undefined): ArchivePage[] {
	return archiveManifests.flatMap<ArchivePage>((archive) => {
		const source = archiveBaseUrl
			? `${archiveBaseUrl.replace(/\/$/, "")}/${archive.fileName}?v=${archive.version}`
			: "";

		return archive.pages.map((page) => ({
			...page,
			source,
			config: JSON.stringify({
				injectScripts: [
					"/replay/patches/console.js",
					"/replay/patches/navigation.js",
					...archive.injectScripts,
				],
			}),
		}));
	});
}

export type ArchivePageId = ArchivePage["id"];
