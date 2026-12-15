import type { Plugin } from "vite";

const ENTRY_SCRIPT = /<script\b[^>]*\sdata-boot-screen-entry(?=[\s=>])[^>]*>\s*<\/script>/;

function renderBootScreen() {
	return [
		'<div class="bootScreen"></div>',
		'<script type="module" src="/vite/boot-screen/client.ts"></script>',
	].join("\n");
}

export function bootScreenPlugin(): Plugin {
	return {
		name: "app-boot-screen",
		transformIndexHtml: {
			order: "pre",
			handler(html) {
				return html.replace(ENTRY_SCRIPT, renderBootScreen);
			},
		},
	};
}
