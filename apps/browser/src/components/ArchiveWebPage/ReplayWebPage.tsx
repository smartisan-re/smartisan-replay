import "replaywebpage";
import type { ReplayWebPage as ReplayWebPageElement } from "replaywebpage";
import { createEffect, createSignal, onCleanup, onMount, type JSX } from "solid-js";

// TODO: Load replaywebpage when the component mounts instead of when its module is imported.
export interface ReplayWebPageProps {
	source: string;
	url: string;
	ts?: string;
	embed?: ReplayWebPageElement["embed"];
	noCache?: ReplayWebPageElement["noCache"];
	replaybase?: ReplayWebPageElement["replaybase"];
	config?: ReplayWebPageElement["config"];
	class?: string;
	style?: JSX.CSSProperties;
}

export function ReplayWebPage(props: ReplayWebPageProps) {
	let rootElement!: HTMLDivElement;
	const [replayElement, setReplayElement] = createSignal<ReplayWebPageElement>();

	onMount(() => {
		const element = document.createElement("replay-web-page") as ReplayWebPageElement;
		element.style.display = "block";
		element.style.inlineSize = "100%";
		element.style.blockSize = "100%";
		rootElement.append(element);
		setReplayElement(element);
	});

	onCleanup(() => {
		replayElement()?.remove();
	});

	createEffect(() => {
		const element = replayElement();
		if (!element) {
			return;
		}

		element.config = props.config ?? "";
		element.source = props.source;
		element.url = props.url;
		element.ts = props.ts ?? "";
		element.embed = props.embed ?? "replayonly";
		element.noCache = props.noCache ?? true;
		element.replaybase = props.replaybase ?? "/replay/";
	});

	return (
		<div
			ref={rootElement}
			class={props.class}
			style={{
				display: "block",
				"inline-size": "100%",
				"block-size": "100%",
				...props.style,
			}}
		/>
	);
}
