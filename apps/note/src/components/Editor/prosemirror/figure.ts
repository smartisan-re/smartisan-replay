import { closeHistory } from "prosemirror-history";
import { Fragment, type Node as PMNode, type NodeSpec, Slice } from "prosemirror-model";
import {
	NodeSelection,
	Plugin,
	PluginKey,
	TextSelection,
	type Transaction,
} from "prosemirror-state";
import { dropPoint } from "prosemirror-transform";
import { Decoration, DecorationSet, type EditorView, type NodeView } from "prosemirror-view";
import classes from "../prosemirror.module.scss";

/**
 * A block-level figure with an image and an editable caption.
 *
 * DOM shape:
 *   <figure>
 *     <img src="…" alt="(= caption text)" contenteditable="false" draggable="false">
 *     <figcaption>…inline content…</figcaption>
 *   </figure>
 *
 * The NodeView keeps `img.alt` in sync with the live figcaption text.
 * Don't parse external <figure> HTML: dropped images must go through the
 * drop plugin so the document never links directly to a remote image.
 */
export const figureNodeSpec: NodeSpec = {
	attrs: {
		src: { default: "", validate: "string" },
		alt: { default: "", validate: "string" },
	},
	content: "inline*",
	group: "block",
	defining: true,
	isolating: true,
	draggable: true,
	toDOM(node) {
		return [
			"figure",
			[
				"img",
				{
					src: node.attrs.src,
					alt: node.attrs.alt,
					contenteditable: "false",
					draggable: "false",
				},
			],
			["figcaption", 0],
		];
	},
};

/** NodeView keeps `<img alt>` in sync with the live figcaption text. */
export function figureNodeView(
	node: PMNode,
	view: EditorView,
	getPos: () => number | undefined,
): NodeView {
	// Outer container — receives drag events when the user grabs the handle.
	// The figure node has `draggable: true` in its spec, so ProseMirror will
	// treat a `dragstart` originating inside this NodeView as a drag of the
	// whole figure node. We make the container itself NOT draggable so plain
	// clicks / text selection in the caption are not hijacked; only the
	// dedicated handle below is `draggable="true"`.
	const dom = document.createElement("div");
	dom.className = classes.detail_note_image_layout!;
	dom.setAttribute("draggable", "false");

	const figure = document.createElement("figure");

	const img = document.createElement("img");
	img.src = node.attrs.src;
	img.alt = node.textContent || node.attrs.alt || "";
	img.contentEditable = "false";
	img.draggable = false;

	const caption = document.createElement("figcaption");

	figure.append(img, caption);

	// Clicking anywhere on the figure (the image, the padding around it, etc.)
	// — but NOT on the figcaption itself — should select the figure as a node
	// rather than place the cursor inside the (possibly hidden) figcaption.
	// Caption editing is opted into explicitly via the edit button.
	figure.addEventListener("mousedown", (event) => {
		if (event.button !== 0) return;
		// If a child handler (edit / delete / drag handle button) has already
		// preventDefault'd this event, defer to it.
		if (event.defaultPrevented) return;
		const target = event.target as Node;
		if (caption.contains(target)) return;
		const pos = getPos();
		if (pos == null) return;
		event.preventDefault();
		view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
		view.focus();
	});

	// "Edit caption" button — moves the selection to the END of the
	// figcaption. The caption plugin then tags this figure as caption-active
	// so the (otherwise hidden) figcaption becomes visible for editing.
	const editButton = document.createElement("button");
	editButton.type = "button";
	editButton.className = classes.edit_des!;
	editButton.setAttribute("contenteditable", "false");
	editButton.setAttribute("aria-label", "Edit caption");
	editButton.addEventListener("mousedown", (event) => {
		if (event.button !== 0) return;
		// Prevent PM from turning the click into a NodeSelection of the
		// figure (it's a contenteditable=false child).
		event.preventDefault();
		const pos = getPos();
		if (pos == null) return;
		const live = view.state.doc.nodeAt(pos);
		if (!live) return;
		// End of figcaption inline content == pos + 1 + content.size.
		const captionEnd = pos + 1 + live.content.size;
		view.dispatch(view.state.tr.setSelection(TextSelection.create(view.state.doc, captionEnd)));
		view.focus();
	});

	// "Delete" button — removes the whole figure node.
	const deleteButton = document.createElement("button");
	deleteButton.type = "button";
	deleteButton.className = classes.delete!;
	deleteButton.setAttribute("contenteditable", "false");
	deleteButton.setAttribute("aria-label", "Delete image");
	deleteButton.addEventListener("mousedown", (event) => {
		if (event.button !== 0) return;
		event.preventDefault();
		const pos = getPos();
		if (pos == null) return;
		const live = view.state.doc.nodeAt(pos);
		if (!live) return;
		view.dispatch(view.state.tr.delete(pos, pos + live.nodeSize));
		view.focus();
	});

	// Drag handle. A `<button>` with an accessible label is the most standards-
	// friendly element for a discrete interactive control; making it draggable
	// turns it into the drag source while keeping it keyboard-focusable.
	const handle = document.createElement("button");
	handle.type = "button";
	handle.className = classes.drag!;
	handle.setAttribute("draggable", "true");
	handle.setAttribute("contenteditable", "false");
	handle.setAttribute("aria-label", "Drag image");
	// Avoid stealing focus from the editor on click; the button exists for
	// the dragstart gesture, not for activation.
	handle.tabIndex = -1;
	// NOTE: do NOT preventDefault on the handle's mousedown. On a
	// `draggable="true"` element, preventing the default mousedown blocks
	// the browser from initiating an HTML5 drag in Chromium/WebKit, which
	// would defeat the whole point of the handle. Selection side-effects
	// from clicking the handle are negligible — PM will restore a sensible
	// selection on drop.

	// Replace the default drag image (the handle button alone) with the
	// whole figure container so the user sees a thumbnail of what they are
	// actually moving. This is independent from any future "live insertion
	// preview" feature (which concerns the drop indicator, not the drag
	// image).
	handle.addEventListener("dragstart", (event) => {
		if (!event.dataTransfer) return;
		const rect = dom.getBoundingClientRect();
		const offsetX = event.clientX - rect.left;
		const offsetY = event.clientY - rect.top;
		event.dataTransfer.setDragImage(dom, offsetX, offsetY);
	});

	dom.append(figure, editButton, deleteButton, handle);

	return {
		dom,
		contentDOM: caption,
		update(updated) {
			if (updated.type !== node.type) return false;
			if (updated.attrs.src !== img.getAttribute("src")) {
				img.src = updated.attrs.src;
			}
			const nextAlt = updated.textContent || updated.attrs.alt || "";
			if (img.alt !== nextAlt) img.alt = nextAlt;
			return true;
		},
		ignoreMutation(mutation) {
			// Don't let attribute mutations on the (non-editable) <img> or any
			// of the side buttons bubble up as content changes. Mutations
			// inside the figcaption are handled by ProseMirror normally because
			// contentDOM = caption.
			const target = mutation.target as Node;
			return (
				target === img ||
				handle.contains(target) ||
				editButton.contains(target) ||
				deleteButton.contains(target)
			);
		},
	};
}

/**
 * Insert a figure right after the top-level block containing the cursor.
 * The selection is moved into the new (empty) figcaption.
 */
export function insertFigureAfterCurrentBlock(view: EditorView, src: string): void {
	const { state } = view;
	const figureType = state.schema.nodes.figure;
	if (!figureType) return;

	const figure = figureType.create({ src, alt: "" });
	const { $from } = state.selection;

	// `$from.after(1)` is the position right after the top-level block that
	// contains the cursor. When the doc is empty `$from.depth === 0`; in that
	// case fall back to the end of the document.
	const insertPos = $from.depth >= 1 ? $from.after(1) : state.doc.content.size;

	// Insert without moving the selection. By default the figure has no
	// caption visible — the user opts in by clicking the image.
	const tr = state.tr.insert(insertPos, figure).scrollIntoView();
	view.dispatch(tr);
	view.focus();
}

function figureDropSlice(view: EditorView) {
	const figure = view.state.schema.nodes.figure!.create();
	return new Slice(Fragment.from(figure), 0, 0);
}

export function getExternalFigureSlice(view: EditorView, event: DragEvent) {
	// During dragover only the item types are readable, not the HTML or URLs.
	for (const item of event.dataTransfer!.items) {
		if (item.kind === "file" && item.type.startsWith("image/")) return figureDropSlice(view);
	}
}

function droppedImageSource(data: DataTransfer) {
	const html = data.getData("text/html");
	if (html) {
		const template = document.createElement("template");
		template.innerHTML = html;
		const image = template.content.querySelector("img[src]");
		if (!image || template.content.textContent?.trim()) return;
		const src = image.getAttribute("src")!;
		if (/^(https?:|data:image\/|blob:)/i.test(src)) return src;
	}

	const url = data
		.getData("text/uri-list")
		.split(/\r?\n/)
		.find((line) => !line.startsWith("#"));
	if (!url) return;
	if (url.startsWith("data:image/")) return url;
	if (!/^https?:/i.test(url)) return;
	// Without an <img>, leave ordinary link drops to ProseMirror.
	if (html || /\.(avif|gif|jpe?g|png|svg|webp)$/i.test(new URL(url).pathname)) return url;
}

async function downloadImage(src: string) {
	try {
		const response = await fetch(src, { credentials: "omit" });
		if (!response.ok) return;
		const image = await response.blob();
		if (image.type.startsWith("image/")) return image;
	} catch {
		// A cross-origin image may be visible on the source page but not readable here.
	}
}

function insertDroppedImages(tr: Transaction, pos: number, images: Blob[]) {
	const figure = tr.doc.type.schema.nodes.figure!;
	const nodes = images.map((image) => figure.create({ src: URL.createObjectURL(image) }));
	return closeHistory(tr.insert(pos, nodes)).setMeta("uiEvent", "drop");
}

export function createFigureDropPlugin() {
	const key = new PluginKey<DecorationSet>("figureDrop");

	async function insertWebImage(view: EditorView, pos: number, src: string) {
		const id = Symbol();
		const marker = Decoration.widget(pos, () => document.createElement("span"), { id });
		view.dispatch(view.state.tr.setMeta(key, { add: marker }));

		const image = await downloadImage(src);
		if (view.isDestroyed) return;
		const pending = key.getState(view.state);
		const target = pending?.find(undefined, undefined, (spec) => spec.id === id)[0];
		if (!target) return;
		const tr = view.state.tr.setMeta(key, { remove: target });
		if (image) insertDroppedImages(tr, target.from, [image]);
		view.dispatch(tr);
	}

	return new Plugin<DecorationSet>({
		key,
		// Map pending downloads through edits without putting placeholders in the document.
		state: {
			init: () => DecorationSet.empty,
			apply(tr, pending) {
				const change = tr.getMeta(key) as { add: Decoration } | { remove: Decoration } | undefined;
				if (change && "add" in change) return pending.add(tr.doc, [change.add]);
				if (change) pending = pending.remove([change.remove]);
				return pending.map(tr.mapping, tr.doc);
			},
		},
		props: {
			handleDrop(view, event) {
				if (view.dragging) return false;
				const data = event.dataTransfer!;
				const files = Array.from(data.files).filter((file) => file.type.startsWith("image/"));
				const src = files.length ? undefined : droppedImageSource(data);
				if (!files.length && !src) return false;

				const { state } = view;
				const point = view.posAtCoords({ left: event.clientX, top: event.clientY })!;
				const pos = dropPoint(state.doc, point.pos, figureDropSlice(view));
				if (pos === null) return true;

				if (src) void insertWebImage(view, pos, src);
				else view.dispatch(insertDroppedImages(state.tr, pos, files));
				view.focus();
				return true;
			},
		},
	});
}

/**
 * Toggles caption visibility on each figure via node decorations:
 *
 *  - `isCaptionEmpty`  — the figure's figcaption inline content is empty.
 *  - `isCaptionActive` — the current selection is anywhere inside the figure.
 *
 * The CSS hides the figcaption when it is empty AND not active, which gives
 * the desired "no caption by default, click the image to start a caption,
 * walk away from an empty caption and it disappears" behaviour without
 * touching the underlying document structure.
 */
export function createFigureCaptionPlugin(): Plugin {
	return new Plugin({
		props: {
			decorations(state) {
				const decos: Decoration[] = [];
				const { from, to } = state.selection;
				state.doc.descendants((node, pos) => {
					if (node.type.name !== "figure") return true;
					const end = pos + node.nodeSize;
					const empty = node.content.size === 0;
					const active = from >= pos && to <= end;
					const captionClasses: string[] = [];
					if (empty) captionClasses.push(classes.isCaptionEmpty!);
					if (active) captionClasses.push(classes.isCaptionActive!);
					if (captionClasses.length > 0) {
						decos.push(Decoration.node(pos, end, { class: captionClasses.join(" ") }));
					}
					// Don't descend — figcaption inline content can't contain figures.
					return false;
				});
				return DecorationSet.create(state.doc, decos);
			},
		},
	});
}

/**
 * Ensure the document never ends with a non-textblock (e.g. a figure). When
 * the last top-level node is a figure the user has nowhere to click below it
 * to place a cursor — and ProseMirror's default click handling then resolves
 * to a top-level position whose `$from.before()` throws
 * "There is no position before the top-level node".
 *
 * We fix this structurally by appending an empty paragraph after the trailing
 * figure, the same trick Tiptap / Notion use for their trailing-node behaviour.
 */
export function createTrailingParagraphPlugin(): Plugin {
	return new Plugin({
		appendTransaction(_trs, _oldState, newState) {
			const { doc, schema, tr } = newState;
			const paragraph = schema.nodes.paragraph;
			if (!paragraph) return null;
			const last = doc.lastChild;
			if (!last) return null;
			if (last.type.name !== "figure") return null;
			return tr.insert(doc.content.size, paragraph.create());
		},
	});
}
