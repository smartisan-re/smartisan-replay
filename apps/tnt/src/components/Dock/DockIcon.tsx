import { mergeRefs } from "@solid-primitives/refs";
import { Animation } from "@sos/ui/primitive";
import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index853.module.scss";

interface DockIconProps extends JSX.HTMLAttributes<HTMLButtonElement> {
	dotCount?: number;
}

export function DockIcon(props: DockIconProps) {
	const [local, others] = splitProps(props, ["dotCount", "class", "children", "ref"]);
	let button!: HTMLButtonElement;
	const dots = () => Array.from({ length: local.dotCount ?? 0 });

	return (
		<button
			ref={mergeRefs((node: HTMLButtonElement) => {
				button = node;
			}, local.ref)}
			type="button"
			class={clsx(classes.layout__desktop_quick_item_view, local.class)}
			{...others}
		>
			<Animation.ScrollTimeline.Item
				timeline="view"
				measureElement={() => button}
				class={classes.itemContent}
			>
				{local.children}
				<div class={classes.app_dot_container} aria-hidden="true">
					<For each={dots()}>{() => <div class={classes.app_dot} />}</For>
				</div>
			</Animation.ScrollTimeline.Item>
		</button>
	);
}
