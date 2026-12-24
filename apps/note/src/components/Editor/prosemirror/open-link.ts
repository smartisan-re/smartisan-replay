import { Plugin } from "prosemirror-state";

function clickedLink(event: MouseEvent) {
	if (event.button !== 0 || !(event.target instanceof Element)) return null;
	const link = event.target.closest<HTMLAnchorElement>("a[href]");
	if (
		link?.dataset.nativeLink === "true" &&
		["http:", "https:", "mailto:"].includes(link.protocol)
	) {
		return null;
	}
	return link;
}

function openLink(link: HTMLAnchorElement) {
	const window = link.ownerDocument.defaultView!;
	if (link.protocol === "mailto:") {
		window.location.assign(link.href);
	} else if (link.protocol === "https:" || link.protocol === "http:") {
		window.open(link.href, "_blank", "noopener,noreferrer");
	}
}

export function createOpenLinkPlugin(): Plugin {
	return new Plugin({
		props: {
			handleClick(_view, _pos, event) {
				const link = clickedLink(event);
				if (!link) return false;
				openLink(link);
				return true;
			},
			handleDOMEvents: {
				click(_view, event) {
					const link = clickedLink(event);
					if (!link) return false;
					event.preventDefault();
					// ProseMirror handles mouseup; virtual clicks have no preceding mouseup.
					if (event.detail === 0) openLink(link);
					return true;
				},
			},
		},
	});
}
