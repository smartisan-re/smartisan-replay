import { Plugin } from "prosemirror-state";

export function createOpenLinkPlugin(): Plugin {
	return new Plugin({
		props: {
			handleDOMEvents: {
				click(view, event) {
					if (event.button !== 0 || (!event.ctrlKey && !event.metaKey)) return false;

					const target =
						event.target instanceof Element
							? event.target
							: event.target instanceof Node
								? event.target.parentElement
								: null;
					const link = target?.closest<HTMLAnchorElement>("a[href]");
					if (!link || !view.dom.contains(link)) return false;

					event.preventDefault();
					if (link.protocol === "https:" || link.protocol === "http:") {
						view.dom.ownerDocument.defaultView?.open(link.href, "_blank", "noopener,noreferrer");
					}
					return true;
				},
			},
		},
	});
}
