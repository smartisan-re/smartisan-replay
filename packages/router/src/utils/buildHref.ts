/** @internal */
export type SerializablePathValue = string | number;

export type SerializableSearchValue = string | number | boolean;

export interface SerializableRouteTarget {
	to: string;
	params?: Record<string, SerializablePathValue | readonly SerializablePathValue[] | undefined>;
	search?: Record<
		string,
		SerializableSearchValue | readonly SerializableSearchValue[] | null | undefined
	>;
	hash?: string | null;
}

const namedParamPattern = /^:([^?]+)(\?)?$/;

function missingParam(name: string, pattern: string): Error {
	return new Error(`Missing required path parameter "${name}" for route "${pattern}".`);
}

function serializePath(target: SerializableRouteTarget): string {
	const params = target.params ?? {};
	const consumedParams = new Set<string>();

	const segments = target.to.split("/").flatMap((segment) => {
		const namedParam = namedParamPattern.exec(segment);

		if (namedParam) {
			const name = namedParam[1]!;
			const optionalMarker = namedParam[2];
			const value = params[name];
			consumedParams.add(name);

			if (value === undefined || value === "") {
				if (optionalMarker) return [];
				throw missingParam(name, target.to);
			}

			if (Array.isArray(value)) {
				throw new TypeError(`Path parameter "${name}" cannot be an array.`);
			}

			return encodeURIComponent(String(value));
		}

		if (segment.startsWith("*")) {
			const name = segment.slice(1);
			if (!name) {
				throw new Error(`Route "${target.to}" contains an unnamed wildcard parameter.`);
			}

			const value = params[name];
			consumedParams.add(name);
			if (value === undefined || value === "") throw missingParam(name, target.to);

			const values = Array.isArray(value) ? value : String(value).split("/");
			if (values.length === 0 || values.some((part) => String(part) === "")) {
				throw missingParam(name, target.to);
			}

			return values.map((part) => encodeURIComponent(String(part)));
		}

		return segment;
	});

	const unknownParam = Object.keys(params).find((name) => !consumedParams.has(name));
	if (unknownParam) {
		throw new Error(`Unknown path parameter "${unknownParam}" for route "${target.to}".`);
	}

	const result = segments.join("/");
	return result === "" && target.to.startsWith("/") ? "/" : result;
}

function serializeSearch(search: SerializableRouteTarget["search"]): string {
	if (!search) return "";

	const result = new URLSearchParams();
	for (const key of Object.keys(search).sort()) {
		const value = search[key];
		if (value === null || value === undefined) continue;

		const values = Array.isArray(value) ? value : [value];
		for (const item of values) result.append(key, String(item));
	}

	const serialized = result.toString();
	return serialized ? `?${serialized}` : "";
}

function serializeHash(hash: SerializableRouteTarget["hash"]): string {
	if (hash === null || hash === undefined || hash === "") return "";
	if (hash.startsWith("#")) {
		throw new Error("Route target hash must not start with '#'.");
	}

	return `#${encodeURIComponent(hash)}`;
}

export function buildHref(target: SerializableRouteTarget): string {
	return `${serializePath(target)}${serializeSearch(target.search)}${serializeHash(target.hash)}`;
}
