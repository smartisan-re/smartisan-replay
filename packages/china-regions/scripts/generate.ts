import { createReadStream } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline";
import type { ChinaRegion } from "../src/types.ts";
import { regionCoordinateOverrides } from "./region-coordinate-overrides.ts";

const packageRoot = path.resolve(import.meta.dirname, "..");
const regionsPath = path.join(packageRoot, "upstream/src/采集到的数据/ok_data_level3.csv");
const outputPath = path.join(packageRoot, "src/generated/regions.json");

interface Coordinate {
	longitude: number;
	latitude: number;
}

function readArgument(name: string) {
	const index = process.argv.indexOf(name);
	const value = index === -1 ? undefined : process.argv[index + 1];
	if (!value || value.startsWith("--")) {
		throw new TypeError(`${name} requires a file path`);
	}
	return path.resolve(value);
}

function parseCsvFields(line: string, fieldLimit = Number.POSITIVE_INFINITY) {
	const fields: string[] = [];
	let field = "";
	let quoted = false;

	for (let index = 0; index < line.length; index += 1) {
		const character = line[index];
		if (character === '"') {
			if (quoted && line[index + 1] === '"') {
				field += '"';
				index += 1;
			} else {
				quoted = !quoted;
			}
		} else if (character === "," && !quoted) {
			fields.push(field);
			field = "";
			if (fields.length === fieldLimit) return fields;
		} else {
			field += character;
		}
	}

	fields.push(field);
	return fields;
}

async function forEachCsvRow(
	filePath: string,
	fieldLimit: number,
	visit: (fields: string[], lineNumber: number) => void,
) {
	const lines = createInterface({
		input: createReadStream(filePath, { encoding: "utf8" }),
		crlfDelay: Number.POSITIVE_INFINITY,
	});
	let lineNumber = 0;

	for await (const sourceLine of lines) {
		lineNumber += 1;
		const line = lineNumber === 1 ? sourceLine.replace(/^\uFEFF/, "") : sourceLine;
		visit(parseCsvFields(line, fieldLimit), lineNumber);
	}
}

const PI = Math.PI;
const EARTH_AXIS = 6_378_245;
const ECCENTRICITY_SQUARED = 0.006_693_421_622_965_943;

function transformLatitude(longitude: number, latitude: number) {
	let result =
		-100 +
		2 * longitude +
		3 * latitude +
		0.2 * latitude * latitude +
		0.1 * longitude * latitude +
		0.2 * Math.sqrt(Math.abs(longitude));
	result += ((20 * Math.sin(6 * longitude * PI) + 20 * Math.sin(2 * longitude * PI)) * 2) / 3;
	result += ((20 * Math.sin(latitude * PI) + 40 * Math.sin((latitude / 3) * PI)) * 2) / 3;
	result += ((160 * Math.sin((latitude / 12) * PI) + 320 * Math.sin((latitude * PI) / 30)) * 2) / 3;
	return result;
}

function transformLongitude(longitude: number, latitude: number) {
	let result =
		300 +
		longitude +
		2 * latitude +
		0.1 * longitude * longitude +
		0.1 * longitude * latitude +
		0.1 * Math.sqrt(Math.abs(longitude));
	result += ((20 * Math.sin(6 * longitude * PI) + 20 * Math.sin(2 * longitude * PI)) * 2) / 3;
	result += ((20 * Math.sin(longitude * PI) + 40 * Math.sin((longitude / 3) * PI)) * 2) / 3;
	result +=
		((150 * Math.sin((longitude / 12) * PI) + 300 * Math.sin((longitude / 30) * PI)) * 2) / 3;
	return result;
}

function isOutsideChina(longitude: number, latitude: number) {
	return longitude < 72.004 || longitude > 137.8347 || latitude < 0.8293 || latitude > 55.8271;
}

function gcj02ToWgs84(longitude: number, latitude: number): Coordinate {
	if (isOutsideChina(longitude, latitude)) return { longitude, latitude };

	let latitudeOffset = transformLatitude(longitude - 105, latitude - 35);
	let longitudeOffset = transformLongitude(longitude - 105, latitude - 35);
	const latitudeRadians = (latitude / 180) * PI;
	const sine = Math.sin(latitudeRadians);
	const magic = 1 - ECCENTRICITY_SQUARED * sine * sine;
	const squareRootMagic = Math.sqrt(magic);
	latitudeOffset =
		(latitudeOffset * 180) /
		(((EARTH_AXIS * (1 - ECCENTRICITY_SQUARED)) / (magic * squareRootMagic)) * PI);
	longitudeOffset =
		(longitudeOffset * 180) / ((EARTH_AXIS / squareRootMagic) * Math.cos(latitudeRadians) * PI);

	return {
		longitude: longitude * 2 - (longitude + longitudeOffset),
		latitude: latitude * 2 - (latitude + latitudeOffset),
	};
}

function roundCoordinate(value: number) {
	return Math.round(value * 1_000_000) / 1_000_000;
}

async function readCoordinates(filePath: string) {
	const coordinates = new Map<string, Coordinate>();

	await forEachCsvRow(filePath, 6, (fields, lineNumber) => {
		if (lineNumber === 1) {
			const expectedHeader = "id,pid,deep,name,ext_path,geo";
			if (fields.join(",") !== expectedHeader) {
				throw new Error(`Unexpected coordinate CSV header: ${fields.join(",")}`);
			}
			return;
		}

		const [id, , , , , geo] = fields;
		if (!id || !geo || geo === "EMPTY") return;
		const [longitudeText, latitudeText] = geo.split(" ");
		const longitude = Number(longitudeText);
		const latitude = Number(latitudeText);
		if (!Number.isFinite(longitude) || !Number.isFinite(latitude)) {
			throw new Error(`Invalid coordinate on line ${lineNumber}: ${geo}`);
		}
		coordinates.set(id, gcj02ToWgs84(longitude, latitude));
	});

	return coordinates;
}

async function readRegions(coordinates: ReadonlyMap<string, Coordinate>) {
	const regions: ChinaRegion[] = [];
	const excludedRegionIds = new Set(["91"]);

	await forEachCsvRow(regionsPath, 8, (fields, lineNumber) => {
		if (lineNumber === 1) {
			const expectedHeader = "id,pid,deep,name,pinyin_prefix,pinyin,ext_id,ext_name";
			if (fields.join(",") !== expectedHeader) {
				throw new Error(`Unexpected region CSV header: ${fields.join(",")}`);
			}
			return;
		}

		const [id, parentId, levelText, name, pinyinInitial, pinyin, , fullName] = fields;
		if (id === "91" || (parentId !== undefined && excludedRegionIds.has(parentId))) {
			if (id) excludedRegionIds.add(id);
			return;
		}
		const level = Number(levelText);
		if (
			!id ||
			parentId === undefined ||
			(level !== 0 && level !== 1 && level !== 2) ||
			!name ||
			!pinyinInitial ||
			!pinyin ||
			!fullName
		) {
			throw new Error(`Invalid region data on line ${lineNumber}`);
		}
		const coordinate = coordinates.get(id);
		const regionCoordinates = coordinate
			? {
					longitude: roundCoordinate(coordinate.longitude),
					latitude: roundCoordinate(coordinate.latitude),
				}
			: { longitude: null, latitude: null };
		const region: ChinaRegion = {
			id,
			parentId: parentId === "0" ? null : parentId,
			level,
			name,
			fullName,
			pinyinInitial,
			pinyin,
			...regionCoordinates,
		};
		// 修正上游截短的简称，并同步名称对应的拼音；不修改 subtree 源数据。
		if (id === "520203") {
			region.name = fullName;
			region.pinyin = "liu zhi te qu";
		}
		regions.push(region);
	});

	return regions;
}

async function main() {
	const geoPath = readArgument("--geo");
	const coordinates = await readCoordinates(geoPath);
	for (const [id, { longitude, latitude }] of Object.entries(regionCoordinateOverrides)) {
		coordinates.set(id, { longitude, latitude });
	}
	const regions = await readRegions(coordinates);

	await mkdir(path.dirname(outputPath), { recursive: true });
	await writeFile(outputPath, `${JSON.stringify(regions)}\n`, "utf8");
	console.log(
		`Generated ${regions.length} regions (${coordinates.size} with coordinates) at ${outputPath}`,
	);
}

try {
	await main();
} catch (error) {
	console.error(error instanceof Error ? error.message : error);
	process.exitCode = 1;
}
