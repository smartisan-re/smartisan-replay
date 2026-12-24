import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { assertFontEngine, fontEngine, fontEngineBinary } from "../src/utils/fontEngine.ts";

function run(command: string, args: string[], options: { cwd: string; env?: NodeJS.ProcessEnv }) {
	return new Promise<void>((resolve, reject) => {
		const child = spawn(command, args, { ...options, stdio: "inherit" });
		child.once("error", reject);
		child.once("exit", (code, signal) => {
			if (code === 0) resolve();
			else reject(new Error(`${command} failed (${signal ?? code})`));
		});
	});
}

async function setup() {
	if (process.env.CN_FONT_SPLIT_BIN) {
		throw new Error("Unset CN_FONT_SPLIT_BIN before running pnpm -w run postinstall.");
	}

	try {
		await assertFontEngine();
		console.log(`Font engine ${fontEngine.version} is already installed.`);
		return;
	} catch {
		// Install only when absent or different from the pinned version.
	}

	// Run the upstream installer in an empty directory: a failed download must
	// not relabel an older binary as the requested version or destroy that binary.
	const staging = await fs.mkdtemp(path.join(fontEngine.directory, ".font-setup-"));
	try {
		const windows = process.platform === "win32";
		const script = path.join(staging, windows ? "init.ps1" : "init.sh");
		await fs.copyFile(path.join(fontEngine.directory, path.basename(script)), script);
		const install = [script, "i", `${fontEngine.target}@${fontEngine.version}`];
		await run(
			windows ? "powershell.exe" : "bash",
			windows ? ["-ExecutionPolicy", "Bypass", "-File", ...install] : install,
			{ cwd: staging },
		);
		await assertFontEngine(staging);

		// The shell installer can report success after curl fails. Verify that the
		// downloaded library actually loads before replacing the installed engine.
		await run(
			process.execPath,
			[
				"--input-type=module",
				"-e",
				`await import(${JSON.stringify(pathToFileURL(path.join(fontEngine.directory, "node/index.mjs")).href)});`,
			],
			{
				cwd: staging,
				env: { ...process.env, CN_FONT_SPLIT_BIN: path.join(staging, fontEngineBinary) },
			},
		);

		const versionFile = path.join(fontEngine.directory, "version");
		const previous = await fs
			.readFile(versionFile, "utf8")
			.catch((error: NodeJS.ErrnoException) => {
				if (error.code === "ENOENT") return "";
				throw error;
			});
		const versions = previous
			.split(/\r?\n/)
			.filter((line) => line && !line.startsWith(`${fontEngine.target}@`));
		versions.push(`${fontEngine.target}@${fontEngine.version}`);
		await fs.writeFile(path.join(staging, "version"), versions.join("\n") + "\n");

		await fs.rename(
			path.join(staging, fontEngineBinary),
			path.join(fontEngine.directory, fontEngineBinary),
		);
		await fs.rename(path.join(staging, "version"), versionFile);

		await assertFontEngine();
		console.log(`Installed font engine ${fontEngine.version}.`);
	} finally {
		await fs.rm(staging, { recursive: true, force: true });
	}
}

await setup().catch((error: unknown) => {
	console.error(error);
	process.exitCode = 1;
});
