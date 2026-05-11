import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
	resolve: {
		alias: {
			"@sos/app-note": path.resolve(import.meta.dirname, "src"),
		},
	},
	test: {
		// Most tests are pure-logic and run in Node. DOM-touching tests opt in
		// via the `// @vitest-environment happy-dom` directive at the top of
		// the file (see tests/dom/*).
		environment: "node",
		include: ["test/**/*.test.ts"],
	},
});
