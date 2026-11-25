export const archiveManifests = [
	{
		fileName: "smartisan_com_demo.wacz",
		version: "20260707153605633",
		injectScripts: [],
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
	},
	{
		fileName: "changhuxi_com.wacz",
		version: "20261117182208109",
		injectScripts: ["/replay/patches/changhuxi.js"],
		pages: [
			{
				id: "changhuxi",
				title: "畅呼吸",
				url: "http://www.changhuxi.com/air-purifier2/overview",
				replayUrl: "http://www.changhuxi.com/air-purifier2/overview",
				ts: "20261117180925093",
				capturedAt: "2026-11-17T18:09:25.093Z",
			},
		],
	},
] as const;

export type ArchivePageMetadata = (typeof archiveManifests)[number]["pages"][number];
