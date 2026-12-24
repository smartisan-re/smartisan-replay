import assert from "node:assert/strict";
import path from "node:path";
import { describe, it } from "node:test";
import { build } from "vite";

const fixtureEntry = path.resolve(import.meta.dirname, "fixtures/router-treeshake/entry.ts");
const routerSourceRoot = path.resolve(import.meta.dirname, "..");

interface BuildOutput {
	output: Array<{ type: "asset" } | { type: "chunk"; code: string }>;
}

function isBuildOutput(value: unknown): value is BuildOutput {
	return typeof value === "object" && value !== null && "output" in value;
}

void describe("app-scoped router tree-shaking", () => {
	void it("keeps only the imported router API and its dependencies", async () => {
		const result = await build({
			configFile: false,
			logLevel: "silent",
			resolve: {
				alias: {
					"@sos/router": routerSourceRoot,
				},
			},
			build: {
				lib: {
					entry: fixtureEntry,
					formats: ["es"],
				},
				minify: false,
				rollupOptions: {
					external: (id) => id === "@solidjs/router" || id.startsWith("solid-js"),
				},
				write: false,
			},
		});

		const buildResults: unknown[] = Array.isArray(result) ? result : [result];
		const outputs = buildResults.filter(isBuildOutput);
		const code = outputs
			.flatMap((output) => output.output)
			.filter((item) => item.type === "chunk")
			.map((chunk) => chunk.code)
			.join("\n");

		assert.match(code, /function buildHref\(/);
		assert.match(code, /function useNavigate/);
		assert.doesNotMatch(code, /function Link\(/);
		assert.doesNotMatch(code, /function Navigate\(/);
		assert.doesNotMatch(code, /function redirect\(/);
		assert.doesNotMatch(code, /function useCurrentMatches\(/);
		assert.doesNotMatch(code, /function useSearchParams\(/);
	});
});
