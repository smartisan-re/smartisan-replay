import type { Plugin } from "vite";
import { renderBrowserCheck } from "./browser-check";

const ENTRY_SCRIPT = /<script\b[^>]*\sdata-app-entry(?=[\s=>])[^>]*>\s*<\/script>/;

function renderStartup() {
	return [
		'<div class="bootScreen"></div>',
		renderBrowserCheck(),
		'<script type="module" src="/vite/startup/client.ts"></script>',
	].join("\n");
}

export function startupPlugin(): Plugin {
	return {
		name: "app-startup",
		transformIndexHtml: {
			order: "pre",
			handler(html) {
				return html.replace(ENTRY_SCRIPT, renderStartup);
			},
		},
	};
}
