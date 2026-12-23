export function rewriteMediaQueries(rules) {
	for (const rule of rules) {
		if (rule instanceof CSSMediaRule) {
			// Skip the incomplete tablet layout: its narrowed containers let navigation
			// floats squeeze the product content. Keep the desktop's 1220px minimum.
			// Other layout queries follow viewport width, not physical screen width.
			// Keep DPR conditions: standalone ones select high-resolution images.
			const mediaText = rule.media.mediaText;
			const rewritten = mediaText
				.split(/,\s*/)
				.map((query) => {
					if (/\(min-width:\s*737px\)/.test(query) && /\(max-width:\s*1024px\)/.test(query)) {
						return "not all";
					}
					return query.includes("(max-width:")
						? query.replace(/\s+and\s+\(max-device-width:\s*[\d.]+px\)/g, "")
						: query;
				})
				.join(", ");
			if (rewritten !== mediaText) rule.media.mediaText = rewritten;
		}
		if ("cssRules" in rule) rewriteMediaQueries(rule.cssRules);
	}
}
