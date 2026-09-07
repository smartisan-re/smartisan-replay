import { spawn } from "node:child_process";
import { access } from "node:fs/promises";
import path from "node:path";
import { build } from "vite";

const packageRoot = path.resolve(import.meta.dirname, "..");
const objectsDirectory = path.join(packageRoot, "dist/objects");
const manifestPath = path.join(packageRoot, "dist/manifest.json");

function readRequiredEnvironmentVariable(name: string) {
	const value = process.env[name]?.trim();
	if (!value) throw new TypeError(`${name} is required`);
	return value;
}

function createUploadConfiguration() {
	const bucket = readRequiredEnvironmentVariable("PACKAGES_ICONS_R2_BUCKET");
	if (bucket.includes(":") || bucket.includes("/") || bucket.includes("\\")) {
		throw new TypeError("PACKAGES_ICONS_R2_BUCKET must be a bucket name, not a path");
	}

	const remote = (process.env.PACKAGES_ICONS_R2_REMOTE?.trim() || "r2").replace(/:$/, "");
	if (!/^[A-Za-z0-9_]+$/.test(remote)) {
		throw new TypeError(
			"PACKAGES_ICONS_R2_REMOTE may contain only letters, digits and underscores",
		);
	}

	const prefix = process.env.PACKAGES_ICONS_R2_PREFIX?.trim() || "icons";
	const prefixSegments = prefix.split("/");
	if (
		prefix.includes("\\") ||
		prefixSegments.some((segment) => segment === "" || segment === "." || segment === "..")
	) {
		throw new TypeError(
			"PACKAGES_ICONS_R2_PREFIX must be a relative object prefix without empty, . or .. segments",
		);
	}

	const accountId = readRequiredEnvironmentVariable("CLOUDFLARE_ACCOUNT_ID");
	const accessKeyId = readRequiredEnvironmentVariable("CLOUDFLARE_R2_ACCESS_KEY_ID");
	const secretAccessKey = readRequiredEnvironmentVariable("CLOUDFLARE_R2_SECRET_ACCESS_KEY");
	const remoteEnvironmentPrefix = `RCLONE_CONFIG_${remote.toUpperCase()}_`;

	return {
		destination: `${remote}:${bucket}/${prefix}`,
		rcloneEnvironment: {
			...process.env,
			[`${remoteEnvironmentPrefix}TYPE`]: "s3",
			[`${remoteEnvironmentPrefix}PROVIDER`]: "Cloudflare",
			[`${remoteEnvironmentPrefix}ACCESS_KEY_ID`]: accessKeyId,
			[`${remoteEnvironmentPrefix}SECRET_ACCESS_KEY`]: secretAccessKey,
			[`${remoteEnvironmentPrefix}REGION`]: "auto",
			[`${remoteEnvironmentPrefix}ENDPOINT`]: `https://${accountId}.r2.cloudflarestorage.com`,
			[`${remoteEnvironmentPrefix}ACL`]: "private",
			[`${remoteEnvironmentPrefix}NO_CHECK_BUCKET`]: "true",
		},
	};
}

function run(command: string, args: string[], environment?: NodeJS.ProcessEnv) {
	return new Promise<void>((resolve, reject) => {
		const child = spawn(command, args, {
			cwd: packageRoot,
			env: environment,
			stdio: "inherit",
		});

		child.once("error", (error) => {
			if ((error as NodeJS.ErrnoException).code === "ENOENT") {
				reject(
					new Error(`${command} is not installed or is not available in PATH`, { cause: error }),
				);
				return;
			}
			reject(error);
		});
		child.once("exit", (code, signal) => {
			if (code === 0) {
				resolve();
				return;
			}
			reject(
				new Error(
					signal === null
						? `${command} exited with code ${code ?? "unknown"}`
						: `${command} was terminated by ${signal}`,
				),
			);
		});
	});
}

async function main() {
	const { destination, rcloneEnvironment } = createUploadConfiguration();

	await run("rclone", ["version"]);

	console.log("Building icon assets...");
	await build({
		configFile: path.join(packageRoot, "vite/config.ts"),
	});
	await Promise.all([access(objectsDirectory), access(manifestPath)]);

	console.log(`Uploading generated objects to ${destination}/objects...`);
	await run(
		"rclone",
		[
			"copy",
			objectsDirectory,
			`${destination}/objects`,
			"--fast-list",
			"--ignore-existing",
			"--progress",
		],
		rcloneEnvironment,
	);

	console.log(`Publishing manifest to ${destination}/manifest.json...`);
	await run(
		"rclone",
		[
			"copyto",
			manifestPath,
			`${destination}/manifest.json`,
			"--header-upload",
			"Cache-Control: no-store",
			"--ignore-times",
			"--progress",
		],
		rcloneEnvironment,
	);
	console.log("Icon upload complete.");
}

try {
	await main();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
}
