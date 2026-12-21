import { autoMergeListsPlugin } from "@sos/app-note/components/Editor/prosemirror/auto-merge-lists.ts";
import { autospacePlugin } from "@sos/app-note/components/Editor/prosemirror/autospace.ts";
import {
	createFigureCaptionPlugin,
	createFigureDropPlugin,
	createTrailingParagraphPlugin,
	figureNodeView,
	getExternalFigureSlice,
	insertFigureAfterCurrentBlock,
} from "@sos/app-note/components/Editor/prosemirror/figure.ts";
import { createInlineImagePlugin } from "@sos/app-note/components/Editor/prosemirror/inline-image.ts";
import { createInputRulesPlugin } from "@sos/app-note/components/Editor/prosemirror/input-rules.ts";
import { createKeymapPlugins } from "@sos/app-note/components/Editor/prosemirror/keymap.ts";
import { createOpenLinkPlugin } from "@sos/app-note/components/Editor/prosemirror/open-link.ts";
import { createQuickBarCommands } from "@sos/app-note/components/Editor/prosemirror/quickbar-commands.ts";
import {
	mySchema,
	requireNodeType,
} from "@sos/app-note/components/Editor/prosemirror/schema-extended.ts";
import {
	createTaskListBackspaceCommand,
	createTaskListEnterCommand,
} from "@sos/app-note/components/Editor/prosemirror/task-list-commands.ts";
import { taskListItemNodeView } from "@sos/app-note/components/Editor/prosemirror/task-list-node-view.ts";
import { QuickBar } from "@sos/app-note/components/Editor/QuickBar";
import type { InlineImageRenderers, ProseMirrorDocJSON } from "@sos/app-note/documents";
import clsx from "clsx";
import { dropCursor } from "prosemirror-dropcursor";
import { gapCursor } from "prosemirror-gapcursor";
import { history } from "prosemirror-history";
import { DOMParser, Node as ProseMirrorNode } from "prosemirror-model";
import { EditorState, type Transaction } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import { createEffect, createSignal, type JSX, onCleanup, onMount, splitProps } from "solid-js";
import { createPaperLayout } from "./createPaperLayout";
import type { EditorHandle } from "./EditorContext";
import classes from "./index.module.scss";
import prosemirrorClasses from "./prosemirror.module.scss";

export function Editor(
	props: JSX.HTMLAttributes<HTMLDivElement> & {
		initialDoc?: ProseMirrorDocJSON;
		inlineImageRenderers?: InlineImageRenderers;
		onReady?: (handle: EditorHandle) => void;
	},
) {
	const [local, divProps] = splitProps(props, ["initialDoc", "inlineImageRenderers", "onReady"]);
	let containerElement: HTMLDivElement | undefined;
	let contentElement: HTMLDivElement | undefined;
	let viewportElement: HTMLDivElement | undefined;
	let toolbarElement: HTMLDivElement | undefined;
	let lineProbeElement: HTMLDivElement | undefined;

	const [editorState, setEditorState] = createSignal<EditorState | undefined>();
	let viewRef: EditorView | undefined;

	const commands = createQuickBarCommands(
		() => viewRef,
		() => editorState(),
	);

	onMount(() => {
		if (
			!containerElement ||
			!contentElement ||
			!viewportElement ||
			!toolbarElement ||
			!lineProbeElement
		)
			return;
		const initialContentElement = contentElement;

		const taskListDeps = {
			taskListItemType: requireNodeType("task_list_item"),
			paragraphType: requireNodeType("paragraph"),
		};
		const taskListEnter = createTaskListEnterCommand(taskListDeps);
		const taskListBackspace = createTaskListBackspaceCommand(taskListDeps);

		const createInitialDoc = () => {
			if (local.initialDoc) return ProseMirrorNode.fromJSON(mySchema, local.initialDoc);
			return DOMParser.fromSchema(mySchema).parse(initialContentElement);
		};

		const createEditorState = () =>
			EditorState.create({
				doc: createInitialDoc(),
				plugins: [
					createOpenLinkPlugin(),
					createInputRulesPlugin(),
					...createKeymapPlugins({
						commands,
						hardBreakType: mySchema.nodes.hard_break,
						listItemType: mySchema.nodes.list_item,
						taskListEnter,
						taskListBackspace,
					}),
					dropCursor({ color: false, getExternalSlice: getExternalFigureSlice }),
					gapCursor(),
					history(),
					autospacePlugin,
					autoMergeListsPlugin(),
					createInlineImagePlugin(local.inlineImageRenderers),
					createFigureDropPlugin(),
					createFigureCaptionPlugin(),
					createTrailingParagraphPlugin(),
				],
			});

		const initialState = createEditorState();
		setEditorState(initialState);

		const view = new EditorView(containerElement, {
			state: initialState,
			clipboardTextSerializer({ content }) {
				return content.textBetween(0, content.size, "\n\n", (node) =>
					node.type === mySchema.nodes.hard_break ? "\n" : node.textContent,
				);
			},
			handleDOMEvents: {
				paste(view, event) {
					event.preventDefault();
					const text = event.clipboardData?.getData("text/plain");
					if (text) view.pasteText(text, event);
					return true;
				},
			},
			dispatchTransaction(tr: Transaction) {
				const newState = view.state.apply(tr);
				view.updateState(newState);
				setEditorState(newState);
			},
			nodeViews: {
				task_list_item: taskListItemNodeView,
				figure: (node, view, getPos) => figureNodeView(node, view, getPos),
			},
		});
		viewRef = view;
		const disposePaperLayout = createPaperLayout({
			viewport: viewportElement,
			toolbar: toolbarElement,
			content: view.dom,
			lineProbe: lineProbeElement,
		});

		let lastInitialDoc = local.initialDoc;
		createEffect(() => {
			const nextInitialDoc = local.initialDoc;
			if (!viewRef || nextInitialDoc === lastInitialDoc) return;

			lastInitialDoc = nextInitialDoc;
			const nextState = createEditorState();
			viewRef.updateState(nextState);
			setEditorState(nextState);
		});

		local.onReady?.({
			getDocument: () => view.state.doc,
			insertImage: (src) => insertFigureAfterCurrentBlock(view, src),
		});
		onCleanup(() => {
			disposePaperLayout();
			view.destroy();
			viewRef = undefined;
		});
	});

	return (
		<div class={clsx(classes.root, prosemirrorClasses.root)} ref={(el) => (viewportElement = el)}>
			<div
				class={prosemirrorClasses.notePaperLineProbe}
				aria-hidden="true"
				ref={(el) => (lineProbeElement = el)}
			/>
			<QuickBar commands={commands} class={classes.actionBar} ref={(el) => (toolbarElement = el)} />
			<div ref={(el) => (containerElement = el)} {...divProps}>
				<div ref={(el) => (contentElement = el)}></div>
			</div>
		</div>
	);
}
