import { autoMergeListsPlugin } from "@sos/app-note/components/Editor/prosemirror/auto-merge-lists.ts";
import { autospacePlugin } from "@sos/app-note/components/Editor/prosemirror/autospace.ts";
import { createInputRulesPlugin } from "@sos/app-note/components/Editor/prosemirror/input-rules.ts";
import { createKeymapPlugins } from "@sos/app-note/components/Editor/prosemirror/keymap.ts";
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
import { dropCursor } from "prosemirror-dropcursor";
import { gapCursor } from "prosemirror-gapcursor";
import { history } from "prosemirror-history";
import { DOMParser } from "prosemirror-model";
import { EditorState, type Transaction } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import styleStringProsemirror from "prosemirror-view/style/prosemirror.css?inline";
import { createSignal, type JSX, onCleanup, onMount } from "solid-js";
import styleStringEditor from "./index.scss?inline";

export function Editor(props: JSX.HTMLAttributes<HTMLDivElement>) {
	let containerElement: HTMLDivElement | undefined;
	let contentElement: HTMLDivElement | undefined;

	const [editorState, setEditorState] = createSignal<EditorState | undefined>();
	let viewRef: EditorView | undefined;

	const commands = createQuickBarCommands(
		() => viewRef,
		() => editorState(),
	);

	onMount(() => {
		if (!containerElement || !contentElement) return;

		const taskListDeps = {
			taskListItemType: requireNodeType("task_list_item"),
			paragraphType: requireNodeType("paragraph"),
		};
		const taskListEnter = createTaskListEnterCommand(taskListDeps);
		const taskListBackspace = createTaskListBackspaceCommand(taskListDeps);

		const initialState = EditorState.create({
			doc: DOMParser.fromSchema(mySchema).parse(contentElement),
			plugins: [
				createInputRulesPlugin(),
				...createKeymapPlugins({
					commands,
					hardBreakType: mySchema.nodes.hard_break,
					listItemType: mySchema.nodes.list_item,
					taskListEnter,
					taskListBackspace,
				}),
				dropCursor(),
				gapCursor(),
				history(),
				autospacePlugin,
				autoMergeListsPlugin(),
			],
		});
		setEditorState(initialState);

		const view = new EditorView(containerElement, {
			state: initialState,
			dispatchTransaction(tr: Transaction) {
				const newState = view.state.apply(tr);
				view.updateState(newState);
				setEditorState(newState);
			},
			nodeViews: {
				task_list_item: taskListItemNodeView,
			},
		});
		viewRef = view;
		onCleanup(() => {
			view.destroy();
			viewRef = undefined;
		});
	});

	return (
		<div class="background">
			<style>{styleStringEditor}</style>
			<style>{styleStringProsemirror}</style>
			<QuickBar commands={commands} />
			<div ref={(el) => (containerElement = el)} {...props}>
				<div ref={(el) => (contentElement = el)}></div>
			</div>
		</div>
	);
}
