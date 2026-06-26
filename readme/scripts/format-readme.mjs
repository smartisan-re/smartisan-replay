import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const readmePath = resolve("README.md");
const isCheck = process.argv.includes("--check");
const paths = process.argv.slice(2).filter((argument) => !argument.startsWith("-"));
const shouldFormatReadme = paths.length === 0 || paths.some((path) => resolve(path) === readmePath);

if (!shouldFormatReadme) {
	process.exit(0);
}

const source = readFileSync(readmePath, "utf8");
const tablePattern = /<table\b[\s\S]*?<\/table>/gi;

let tableCount = 0;
let changed = false;

const formatted = source.replace(tablePattern, (table) => {
	tableCount += 1;

	const result = spawnSync("pnpm", ["exec", "oxfmt", "--stdin-filepath", "readme-table.html"], {
		encoding: "utf8",
		input: table,
	});

	if (result.status !== 0) {
		const message = result.stderr || result.stdout || "oxfmt failed";
		throw new Error(message.trim());
	}

	const nextTable = result.stdout.trimEnd();
	changed ||= nextTable !== table;
	return nextTable;
});

if (tableCount === 0) {
	throw new Error("No <table> element found in README.md.");
}

if (isCheck) {
	if (changed) {
		console.error("README.md table formatting is not up to date.");
		process.exit(1);
	}

	process.exit(0);
}

if (changed) {
	writeFileSync(readmePath, formatted);
}
