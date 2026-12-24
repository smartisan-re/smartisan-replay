import type { ResolvedConfig } from "vite";

export function resolveAlias(value: string, alias: ResolvedConfig["resolve"]["alias"]): string {
	for (const { find, replacement } of alias) {
		if (typeof find === "string") {
			if (value === find || value.startsWith(find + "/")) {
				return replacement + value.slice(find.length);
			}
		} else if (find.test(value)) {
			return value.replace(find, replacement);
		}
	}
	return value;
}
