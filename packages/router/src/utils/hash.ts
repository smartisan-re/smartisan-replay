/** @internal */
export function parseHash(hash: string): string | undefined {
	const value = hash.startsWith("#") ? hash.slice(1) : hash;
	return value === "" ? undefined : decodeURIComponent(value);
}
