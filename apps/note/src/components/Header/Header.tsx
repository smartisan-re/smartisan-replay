import { useEditorHandle } from "@sos/app-note/components/Editor/EditorContext.ts";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface HeaderProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function Header(props: HeaderProps) {
	const [local, others] = splitProps(props, ["class"]);

	const editor = useEditorHandle();

	function pickImage() {
		const input = document.createElement("input");
		input.type = "file";
		input.accept = "image/*";
		input.style.display = "none";
		input.addEventListener("change", () => {
			const file = input.files?.[0];
			input.remove();
			if (!file) return;
			// Use an object URL instead of a data URL so the image bytes don't
			// have to be base64-encoded into the document. The URL stays valid
			// for the lifetime of the page (we don't revokeObjectURL because
			// the same URL may still be referenced by the document — undo
			// history, copy/paste, etc.).
			const url = URL.createObjectURL(file);
			editor.insertImage(url);
		});
		document.body.appendChild(input);
		input.click();
	}

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.title_bar_start}>
				{/*<button class={clsx(classes.title_bar_button, classes.full_window_button)}></button>*/}
			</div>
			<div class={classes.title_bar_end}>
				{/*<button class={clsx(classes.title_bar_button, classes.text_boom_button)}></button>*/}
				<button
					type="button"
					class={clsx(classes.title_bar_button, classes.insert_image_button)}
					onClick={pickImage}
				></button>
				<button class={clsx(classes.title_bar_button, classes.share_button)}></button>
			</div>
		</div>
	);
}
