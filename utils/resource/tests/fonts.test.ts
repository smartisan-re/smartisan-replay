import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import { afterEach, expect, test } from "vitest";
import androidResource from "../src/vite/index.ts";

const directories: string[] = [];

afterEach(async () => {
	await Promise.all(
		directories.splice(0).map((dir) => fs.rm(dir, { recursive: true, force: true })),
	);
});

async function fixture(config: string) {
	const dir = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "sos-font-test-")));
	directories.push(dir);

	const resources = path.join(dir, "resources");
	await fs.mkdir(resources);
	await fs.copyFile(
		fileURLToPath(
			new URL("../../../apps/app/src/resources/Smartisan_Compact-Regular.otf", import.meta.url),
		),
		path.join(resources, "Sample.otf"),
	);
	await fs.writeFile(path.join(resources, "Sample.config.ts"), `export default ${config};`);
	await fs.writeFile(
		path.join(dir, "entry.scss"),
		'@use "./resources/Sample" as Font; @include Font.styles;',
	);

	return { dir, resources };
}

function codepoints(css: string) {
	const points = new Set<number>();

	for (const match of css.matchAll(/unicode-range:([^;}]+)/g)) {
		for (const range of match[1]!.split(",")) {
			const [from, to] = range.trim().replace(/^U\+/i, "").split("-");
			for (let point = parseInt(from!, 16); point <= parseInt(to ?? from!, 16); point++)
				points.add(point);
		}
	}

	return points;
}

test("scanned subsets preserve full coverage without overlapping remaining shards", async () => {
	const { dir, resources } = await fixture('{ css: { fontFamily: "Full Coverage" } }');
	const cacheDir = path.join(dir, ".cache");
	const compile = async () => {
		const result = await build({
			configFile: false,
			root: dir,
			cacheDir,
			plugins: [androidResource(resources)],
			logLevel: "error",
			build: {
				write: false,
				assetsInlineLimit: 1000000,
				rollupOptions: { input: path.join(dir, "entry.scss") },
			},
		});

		if (!("output" in result)) throw new Error("Expected one build output");
		const css = result.output.find(
			(asset) => asset.type === "asset" && asset.fileName.endsWith(".css"),
		);
		if (css?.type !== "asset") throw new Error("Expected CSS output");
		const source = String(css.source);
		expect(source).not.toContain("data:");
		expect(source).not.toContain("/@fs/");
		return source;
	};

	const fullCoverage = codepoints(await compile());
	await fs.writeFile(
		path.join(resources, "Sample.config.ts"),
		'export default { css: { fontFamily: "Full Coverage" }, scanFiles: ["../**/*.txt"], subsetRemainChars: true };',
	);

	const scanned = path.join(dir, "text.txt");
	await fs.writeFile(scanned, "中");

	const first = await compile();
	expect(codepoints(first)).toEqual(fullCoverage);

	const seen = new Set<number>();
	for (const rule of first.matchAll(/@font-face\s*\{([^}]+)\}/g)) {
		for (const point of codepoints(rule[1]!)) {
			expect(seen.has(point)).toBe(false);
			seen.add(point);
		}
	}
}, 60000);

test("emits subset shards with unicode ranges despite a large asset inline limit", async () => {
	const { dir, resources } = await fixture(
		'{ css: { fontFamily: "Resource Test", fontWeight: "400" }, subsets: [[65, 66, 20013]] }',
	);
	const result = await build({
		configFile: false,
		root: dir,
		cacheDir: path.join(dir, ".cache"),
		plugins: [androidResource(resources)],
		logLevel: "error",
		build: {
			write: false,
			assetsInlineLimit: 1000000,
			rollupOptions: { input: path.join(dir, "entry.scss") },
		},
	});

	if (!("output" in result)) throw new Error("Expected one build output");
	const css = result.output.find(
		(output) => output.type === "asset" && output.fileName.endsWith(".css"),
	);
	expect(css?.type).toBe("asset");
	if (css?.type !== "asset") return;

	const source = String(css.source);
	expect(source).toContain("Resource Test");
	expect(source).not.toContain("data:");
	expect(source).not.toContain("/@fs/");

	const selected = codepoints(source);
	for (const point of [65, 66, 20013]) expect(selected.has(point)).toBe(true);
	// Upstream keeps extra ASCII characters for font features; unrelated CJK
	// characters must still be excluded from a subset-only build.
	expect(new Set([...selected].filter((point) => point > 127))).toEqual(new Set([20013]));

	const fonts = result.output.filter((output) => output.fileName.endsWith(".woff2"));
	expect(fonts.length).toBeGreaterThan(0);
	for (const font of fonts) expect(source).toContain(path.basename(font.fileName));
	expect((await fs.readdir(resources)).sort()).toEqual(["Sample.config.ts", "Sample.otf"]);
}, 60000);
