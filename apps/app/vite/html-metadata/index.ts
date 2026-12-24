import type { Plugin } from "vite";
import { basicMetadata } from "./basic";
import { icons } from "./icons";
import { socialMetadata } from "./social";

const PLACEHOLDER = "<!-- APP_HTML_METADATA -->";

export function htmlMetadataPlugin(): Plugin {
	let origin: string | undefined;
	return {
		name: "app-html-metadata",
		configResolved(config) {
			origin = config.env.VITE_APP_DEPLOY_ORIGIN;
		},
		transformIndexHtml: {
			order: "pre",
			handler(html) {
				return html.replace(PLACEHOLDER, () =>
					[
						...basicMetadata,
						...icons,
						...(origin ? socialMetadata(origin) : ['<meta name="robots" content="noindex" />']),
					].join("\n"),
				);
			},
		},
	};
}
