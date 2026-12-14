import { renderInlineImage } from "@sos/app-note/components/Editor/prosemirror/inline-image.ts";
import { getTextAutospaceRanges } from "@sos/app-note/components/Editor/prosemirror/text-autospace.ts";
import type { InlineImageRenderers } from "@sos/app-note/documents";
import type { Node } from "prosemirror-model";
import { For, type JSX } from "solid-js";
import { Dynamic } from "solid-js/web";
import classes from "./index.module.scss";

function trimTrailingParagraphs(blocks: readonly Node[]) {
	let end = blocks.length;
	while (end > 0) {
		const block = blocks[end - 1]!;
		if (block.type.name !== "paragraph" || block.content.size > 0) break;
		end--;
	}
	return blocks.slice(0, end);
}

export interface SharePicturePreviewProps {
	doc: Node;
	inlineImageRenderers?: InlineImageRenderers;
}

export function SharePicturePreview(props: SharePicturePreviewProps) {
	function renderInline(block: Node): JSX.Element {
		if (!block.childCount) return;

		const ranges = getTextAutospaceRanges(block);
		const children: JSX.Element[] = [];
		let nextRange = 0;
		block.forEach((node, offset) => {
			let content: JSX.Element;
			if (node.isText) {
				const text = node.text!;
				const parts: JSX.Element[] = [];
				let start = 0;
				while (nextRange < ranges.length) {
					const range = ranges[nextRange]!;
					if (range.from >= offset + text.length) break;
					parts.push(text.slice(start, range.from - offset));
					parts.push(
						<span class={classes.textAutospace}>
							{text.slice(range.from - offset, range.to - offset)}
						</span>,
					);
					start = range.to - offset;
					nextRange++;
				}
				parts.push(text.slice(start));
				content = parts;
			} else if (node.type.name === "image") {
				content = renderInlineImage(node, props.inlineImageRenderers);
			} else {
				content = <br />;
			}
			for (const mark of node.marks) {
				const inner = content;
				if (mark.type.name === "strong") content = <strong>{inner}</strong>;
				if (mark.type.name === "link") content = <span class={classes.link}>{inner}</span>;
			}
			children.push(content);
		});
		if (block.lastChild?.type.name === "hard_break") children.push(<br />);
		return children;
	}

	function renderBlock(node: Node): JSX.Element {
		const centered = node.attrs.align === "center" ? classes.centered : undefined;
		switch (node.type.name) {
			case "paragraph":
				return <p class={centered}>{renderInline(node)}</p>;
			case "heading":
				return (
					<Dynamic
						component={`h${node.attrs.level}` as "h1" | "h2" | "h3" | "h4" | "h5" | "h6"}
						class={centered}
					>
						{renderInline(node)}
					</Dynamic>
				);
			case "blockquote":
				return <blockquote>{node.children.map(renderBlock)}</blockquote>;
			case "ordered_list":
				return <ol start={node.attrs.order}>{node.children.map(renderBlock)}</ol>;
			case "bullet_list":
				return <ul>{node.children.map(renderBlock)}</ul>;
			case "list_item":
				return <li>{node.children.map(renderBlock)}</li>;
			case "task_list":
				return <ul class={classes.taskList}>{node.children.map(renderBlock)}</ul>;
			case "task_list_item":
				return <li data-checked={String(node.attrs.checked)}>{renderInline(node)}</li>;
			case "figure":
				return (
					<figure>
						<img class={classes.weibo_note_image} src={node.attrs.src} alt={node.attrs.alt} />
						{node.content.size > 0 && (
							<figcaption class={classes.weibo_image_describe}>{renderInline(node)}</figcaption>
						)}
					</figure>
				);
		}
	}

	return (
		<article class={classes.weibo_body_view}>
			<For each={trimTrailingParagraphs(props.doc.children)}>{renderBlock}</For>
		</article>
	);
}
