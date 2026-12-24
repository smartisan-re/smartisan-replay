import type { InlineImageRenderers } from "@sos/app-note/documents";
import type { Node, NodeSpec } from "prosemirror-model";
import { Plugin } from "prosemirror-state";
import classes from "../prosemirror.module.scss";

export function renderInlineImage(node: Node, renderers?: InlineImageRenderers): HTMLElement {
	const { src, alt } = node.attrs;
	const render = renderers?.[src];
	if (render) return render({ src, alt });

	const image = document.createElement("img");
	image.src = src;
	image.draggable = false;
	image.className = classes.inlineImage!;
	image.alt = alt;
	return image;
}

// Only built-in JSON documents supply inline images. Do not parse external <img> tags.
export const inlineImageNodeSpec: NodeSpec = {
	inline: true,
	group: "inline",
	attrs: {
		src: { validate: "string" },
		alt: { default: "", validate: "string" },
	},
	leafText: (node) => node.attrs.alt,
	toDOM: renderInlineImage,
};

export function createInlineImagePlugin(renderers?: InlineImageRenderers) {
	return new Plugin({
		props: {
			nodeViews: {
				image: (node) => ({ dom: renderInlineImage(node, renderers) }),
			},
			handleDrop(view, _event, slice, moved) {
				if (moved || !view.dragging) return false;
				// A copied selection bypasses DOM parsing and carries its original nodes.
				let containsImage = false;
				slice.content.descendants((node) => {
					if (node.type === view.state.schema.nodes.image) containsImage = true;
				});
				return containsImage;
			},
		},
	});
}
