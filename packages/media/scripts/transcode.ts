import { execFileSync } from "node:child_process";
import { mkdirSync, readdirSync } from "node:fs";
import path from "node:path";

const assetsPath = path.resolve(import.meta.dirname, "../assets");

// 使用 PATH 中的本地 ffmpeg；缺失或转码失败时直接报错，不自动安装。
// 原始 Ogg 保留不变，generated 中的 MP3 随代码提交；重跑会覆盖这些产物。
for (const category of ["alarms", "ringtones"]) {
	const sourcePath = path.join(assetsPath, "original", category);
	const outputPath = path.join(assetsPath, "generated", category);
	mkdirSync(outputPath, { recursive: true });

	for (const filename of readdirSync(sourcePath)
		.filter((name) => name.endsWith(".ogg"))
		.sort()) {
		const outputName = `${path.basename(filename, ".ogg")}.mp3`;
		execFileSync(
			"ffmpeg",
			[
				"-nostdin",
				"-hide_banner",
				"-loglevel",
				"error",
				"-y",
				"-i",
				path.join(sourcePath, filename),
				"-map",
				"0:a:0",
				"-c:a",
				"libmp3lame",
				"-q:a",
				"2",
				"-map_metadata",
				"0",
				path.join(outputPath, outputName),
			],
			{ stdio: "inherit" },
		);
		console.log(`original/${category}/${filename} → generated/${category}/${outputName}`);
	}
}
