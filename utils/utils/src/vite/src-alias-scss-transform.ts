import path from "path";
import type { Plugin } from "vite";

export interface SrcAliasScssTransformOptions {
	/**
	 * Plugin name, typically of the form `<pkg>:scss-alias`.
	 */
	name: string;
	/**
	 * Absolute path to the package's `src/` directory. `@/` references inside
	 * `.scss` / `.sass` / `.css` files located under this directory will be
	 * rewritten to relative paths.
	 */
	srcPath: string;
}

const ALIAS_AT_RULE_RE = /(@(?:use|forward|import)\s+["'])@\/([^"']+)(["'])/g;

const STYLE_ID_RE = /\.(scss|sass|css)(\?|$)/;

/**
 * Creates a Vite plugin that rewrites `@use "@/..."` (and `@forward`,
 * `@import`) inside Sass / CSS files to **relative** paths, before the file
 * reaches the Sass compiler.
 *
 * Why: when Sass loads a file via a *custom* importer, it does NOT apply its
 * built-in CSS `url()` rebasing (that rebasing only happens for files loaded
 * by Sass's own filesystem importer). By rewriting `@/...` to a normal
 * relative path before compilation, every file ends up loaded through Sass's
 * built-in importer, so `url()` in mixin bodies is rebased correctly.
 *
 * Note: this only transforms top-level `.scss`/`.sass`/`.css` files imported
 * by Vite (entry files). Files that Sass loads via `@use`/`@import` from
 * within Sass do not flow through Vite's `transform` hook — for those, an
 * accompanying Sass importer (e.g. `srcAliasSassImporter`) is still needed
 * to resolve `@/` paths.
 */
export function srcAliasScssTransform({ name, srcPath }: SrcAliasScssTransformOptions): Plugin {
	const prefix = srcPath + path.sep;
	return {
		name,
		enforce: "pre",
		transform(code, id) {
			// Strip Vite query / hash to get the bare file path.
			const queryIdx = id.indexOf("?");
			const filePath = queryIdx === -1 ? id : id.slice(0, queryIdx);
			if (!filePath.startsWith(prefix)) return;
			if (!STYLE_ID_RE.test(filePath)) return;
			if (!code.includes("@/")) return;

			const fileDir = path.dirname(filePath);
			let modified = false;
			const replaced = code.replace(
				ALIAS_AT_RULE_RE,
				(_match, head: string, target: string, tail: string) => {
					modified = true;
					const targetAbs = path.join(srcPath, target);
					let rel = path.relative(fileDir, targetAbs);
					if (!rel.startsWith(".")) rel = "./" + rel;
					// SCSS paths use forward slashes on every platform.
					rel = rel.split(path.sep).join("/");
					return head + rel + tail;
				},
			);

			if (!modified) return;
			return { code: replaced, map: null };
		},
	};
}
