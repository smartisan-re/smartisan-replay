import fs from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { getBinName, matchPlatform } from "cn-font-split/dist/load.js";
import { isMusl } from "cn-font-split/dist/node/isMusl.js";

const require = createRequire(import.meta.url);

export const fontEngine = {
	version: "7.6.8",
	directory: path.dirname(require.resolve("cn-font-split")),
	target: matchPlatform(process.platform, process.arch, isMusl),
};

export const fontEngineBinary = getBinName(fontEngine.target);

/** Check before importing upstream: importing it immediately loads the native library. */
export async function assertFontEngine(directory = fontEngine.directory) {
	const binary = path.join(directory, fontEngineBinary);
	if (process.env.CN_FONT_SPLIT_BIN && path.resolve(process.env.CN_FONT_SPLIT_BIN) !== binary) {
		throw new Error(
			"[android-resource] Unset CN_FONT_SPLIT_BIN to use the pinned font engine; run pnpm -w run postinstall.",
		);
	}

	try {
		const versions = (await fs.readFile(path.join(directory, "version"), "utf8"))
			.trim()
			.split(/\r?\n/);
		const installed = versions.filter((line) => line.startsWith(`${fontEngine.target}@`));

		if (installed.length !== 1 || installed[0] !== `${fontEngine.target}@${fontEngine.version}`) {
			throw new Error(
				`expected ${fontEngine.version}, found ${installed.join(", ") || "no version"}`,
			);
		}

		const stat = await fs.stat(binary);
		if (!stat.isFile() || stat.size === 0) throw new Error("native library is empty or missing");
	} catch (cause) {
		throw new Error(
			`[android-resource] Font engine ${fontEngine.version} is not ready. Run pnpm -w run postinstall.`,
			{ cause },
		);
	}
}
