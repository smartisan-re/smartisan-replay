import { execFileSync } from "node:child_process";
import path from "node:path";
import { archiveManifests } from "../src/manifest.ts";

const archivesDirectory = path.resolve(import.meta.dirname, "../web-archives");

function readRequiredEnvironmentVariable(name: string) {
	const value = process.env[name]?.trim();
	if (!value) throw new TypeError(`${name} is required`);
	return value;
}

const bucket = readRequiredEnvironmentVariable("PACKAGES_WEB_ARCHIVE_R2_BUCKET");
const remote = (process.env.PACKAGES_WEB_ARCHIVE_R2_REMOTE?.trim() || "r2").replace(/:$/, "");
if (bucket.includes(":") || bucket.includes("/") || bucket.includes("\\")) {
	throw new TypeError("PACKAGES_WEB_ARCHIVE_R2_BUCKET must be a bucket name, not a path");
}
if (!/^[A-Za-z0-9_]+$/.test(remote)) {
	throw new TypeError(
		"PACKAGES_WEB_ARCHIVE_R2_REMOTE may contain only letters, digits and underscores",
	);
}

const objectPrefix = process.env.PACKAGES_WEB_ARCHIVE_R2_PREFIX?.trim() || "web-archives";
const prefixSegments = objectPrefix.split("/");
if (
	objectPrefix.includes("\\") ||
	prefixSegments.some((segment) => segment === "" || segment === "." || segment === "..")
) {
	throw new TypeError(
		"PACKAGES_WEB_ARCHIVE_R2_PREFIX must be a relative object prefix without empty, . or .. segments",
	);
}

const remoteEnvironmentPrefix = `RCLONE_CONFIG_${remote.toUpperCase()}_`;
const accountId = readRequiredEnvironmentVariable("CLOUDFLARE_ACCOUNT_ID");
const env = {
	...process.env,
	[`${remoteEnvironmentPrefix}TYPE`]: "s3",
	[`${remoteEnvironmentPrefix}PROVIDER`]: "Cloudflare",
	[`${remoteEnvironmentPrefix}ACCESS_KEY_ID`]: readRequiredEnvironmentVariable(
		"CLOUDFLARE_R2_ACCESS_KEY_ID",
	),
	[`${remoteEnvironmentPrefix}SECRET_ACCESS_KEY`]: readRequiredEnvironmentVariable(
		"CLOUDFLARE_R2_SECRET_ACCESS_KEY",
	),
	[`${remoteEnvironmentPrefix}REGION`]: "auto",
	[`${remoteEnvironmentPrefix}ENDPOINT`]: `https://${accountId}.r2.cloudflarestorage.com`,
	[`${remoteEnvironmentPrefix}ACL`]: "private",
	[`${remoteEnvironmentPrefix}NO_CHECK_BUCKET`]: "true",
};

for (const { fileName } of archiveManifests) {
	const source = path.join(archivesDirectory, fileName);
	const destination = `${remote}:${bucket}/${objectPrefix}/${fileName}`;
	console.log(`Uploading ${fileName} to ${destination}...`);
	execFileSync("rclone", ["copyto", source, destination, "--progress"], {
		env,
		stdio: "inherit",
	});
}
