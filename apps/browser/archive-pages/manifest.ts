export const archiveManifest = {
	fileName: "smartisan_com_demo.wacz",
	version: "20260707153605633-1",
	size: 276521496,
	pages: [
		{
			id: "smartisan-tnt-overview",
			title: "坚果 TNT",
			url: "https://www.smartisan.com/tnt/overview",
			replayUrl: "page:0",
			ts: "20260707153029593",
			capturedAt: "2026-07-07T15:30:29.593Z",
		},
		{
			id: "smartisan-r1-overview",
			title: "坚果 R1",
			url: "https://www.smartisan.com/r1/overview",
			replayUrl: "page:1",
			ts: "20260707153345687",
			capturedAt: "2026-07-07T15:33:45.687Z",
		},
	],
} as const;

export type ArchivePageMetadata = (typeof archiveManifest.pages)[number];
