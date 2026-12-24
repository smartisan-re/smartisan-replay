import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function renderBrowserCheck() {
	const fallback = readFileSync(resolve(import.meta.dirname, "unsupported-browser.html"), "utf8");
	const client = readFileSync(resolve(import.meta.dirname, "client.js"), "utf8");
	const fallbackHtml = JSON.stringify(fallback).replaceAll("<", "\\u003c");

	// Run the check as a classic script even when the browser cannot parse modules.
	return `<script>(function (fallbackHtml) {\n${client}\n})(${fallbackHtml});</script>`;
}
