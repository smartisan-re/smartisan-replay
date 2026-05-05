import path from "path";
import type { Plugin } from "vite";

export interface PackageSrcScssTransformOptions {
	/** Plugin name, typically of the form `<pkg>:scss-package-alias`. */
	name: string;
	/** Package name used as the source alias, e.g. `@sos/app-note`. */
	packageName: string;
	/** Absolute path to the package's `src/` directory. */
	srcPath: string;
}

const STYLE_ID_RE = /\.(scss|sass|css)(\?|$)/;

function escapeRegExp(value: string) {
	return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function packageSrcScssTransform({
	name,
	packageName,
	srcPath,
}: PackageSrcScssTransformOptions): Plugin {
	const srcPrefix = srcPath + path.sep;
	const aliasPrefix = packageName + "/";
	const aliasAtRuleRe = new RegExp(
		`(@(?:use|forward|import)\\s+["'])${escapeRegExp(aliasPrefix)}([^"']+)(["'])`,
		"g",
	);

	return {
		name,
		enforce: "pre",
		transform(code, id) {
			const queryIdx = id.indexOf("?");
			const filePath = queryIdx === -1 ? id : id.slice(0, queryIdx);
			if (!filePath.startsWith(srcPrefix)) return;
			if (!STYLE_ID_RE.test(filePath)) return;
			if (!code.includes(aliasPrefix)) return;

			const fileDir = path.dirname(filePath);
			let modified = false;
			const replaced = code.replace(
				aliasAtRuleRe,
				(_match, head: string, target: string, tail: string) => {
					modified = true;
					const targetAbs = path.join(srcPath, target);
					let rel = path.relative(fileDir, targetAbs);
					if (!rel.startsWith(".")) rel = "./" + rel;
					rel = rel.split(path.sep).join("/");
					return head + rel + tail;
				},
			);

			if (!modified) return;
			return { code: replaced, map: null };
		},
	};
}
