import { normalizePath, type Plugin, type Rollup } from "vite";

export function lazyAppPlugin(): Plugin {
	const entries = new Set<string>();

	return {
		name: "lazy-app",
		configResolved(config) {
			for (const { find, replacement } of config.resolve.alias) {
				if (typeof find === "string" && find.startsWith("@sos/app-") && find !== "@sos/app-tnt") {
					entries.add(normalizePath(replacement));
				}
			}
		},
		transform(code, id) {
			if (!entries.has(id)) return;

			// Keep metadata synchronous for the registry and Dock. Only defer the App re-export.
			for (const node of this.parse(code).body) {
				if (
					node.type !== "ExportNamedDeclaration" ||
					!node.source ||
					node.specifiers.length !== 1
				) {
					continue;
				}

				const [specifier] = node.specifiers;
				if (
					specifier?.local.type !== "Identifier" ||
					specifier.local.name !== "default" ||
					specifier.exported.type !== "Identifier" ||
					specifier.exported.name !== "App"
				) {
					continue;
				}

				const { start, end } = node as typeof node & Rollup.AstNode;
				const source = JSON.stringify(node.source.value);
				const replacement = `import { lazy as __lazyApp } from "solid-js"; export const App = __lazyApp(() => import(${source}));`;
				return {
					code: code.slice(0, start) + replacement + code.slice(end),
					map: null,
				};
			}
		},
	};
}
