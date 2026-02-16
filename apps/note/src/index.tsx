import { exampleSetup } from "prosemirror-example-setup";
import styleStringExampleSetup from "prosemirror-example-setup/style/style.css?raw";
import { Schema, DOMParser } from "prosemirror-model";
import { schema } from "prosemirror-schema-basic";
import { addListNodes } from "prosemirror-schema-list";
import { EditorState } from "prosemirror-state";
import { EditorView } from "prosemirror-view";
import styleStringProsemirror from "prosemirror-view/style/prosemirror.css?inline";
import { onCleanup, onMount, type JSX } from "solid-js";
import styleStringEditor from "./index.css?inline";

const mySchema = new Schema({
	nodes: addListNodes(schema.spec.nodes, "paragraph block*", "block"),
	marks: schema.spec.marks,
});

export default function App(props: JSX.HTMLAttributes<HTMLDivElement>) {
	let containerElement: HTMLDivElement | undefined;
	let contentElement: HTMLDivElement | undefined;

	onMount(() => {
		if (!containerElement || !contentElement) return;
		const doc = DOMParser.fromSchema(mySchema).parse(contentElement);
		const view = new EditorView(containerElement, {
			state: EditorState.create({
				doc,
				plugins: exampleSetup({ schema: mySchema }),
			}),
		});
		onCleanup(() => view.destroy());
	});

	return (
		<>
			<style>{styleStringEditor}</style>
			<style>{styleStringProsemirror}</style>
			<style>{styleStringExampleSetup}</style>
			<div ref={(el) => (containerElement = el)} {...props}>
				<div ref={(el) => (contentElement = el)} />
			</div>
		</>
	);
}
