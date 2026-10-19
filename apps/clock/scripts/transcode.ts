import { execFileSync } from "node:child_process";
import { mkdirSync } from "node:fs";
import path from "node:path";

// @source 8.5.3-202207181710-user-drw-afb56dfbfc/system/priv-app/ClockSmartisan/app/src/main/res/raw/timer.ogg
// 使用本地 ffmpeg；原始 Ogg、脚本和生成的 MP3 一同保留。
const assetsPath = path.resolve(import.meta.dirname, "../assets");
const outputPath = path.join(assetsPath, "generated");
mkdirSync(outputPath, { recursive: true });
execFileSync(
	"ffmpeg",
	[
		"-nostdin",
		"-hide_banner",
		"-loglevel",
		"error",
		"-y",
		"-i",
		path.join(assetsPath, "original", "timer.ogg"),
		"-map",
		"0:a:0",
		"-c:a",
		"libmp3lame",
		"-q:a",
		"2",
		"-map_metadata",
		"0",
		path.join(outputPath, "timer.mp3"),
	],
	{ stdio: "inherit" },
);
