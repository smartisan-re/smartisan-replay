import clsx from "clsx";
import { type JSX, Show, splitProps } from "solid-js";
import classes from "./QuickBar.module.scss";

export interface QuickBarCommands {
	getWordCount: () => number;
	toggleHeading: () => void;
	isHeadingActive: () => boolean;
	toggleCenter: () => void;
	isCenterActive: () => boolean;
	isCenterDisabled: () => boolean;
	toggleList: () => void;
	isListActive: () => boolean;
	toggleBold: () => void;
	isBoldActive: () => boolean;
	isBoldDisabled: () => boolean;
	toggleBlockquote: () => void;
	isBlockquoteActive: () => boolean;
	toggleTaskList: () => void;
	isTaskListActive: () => boolean;
}

export interface QuickBarProps extends JSX.HTMLAttributes<HTMLDivElement> {
	commands?: QuickBarCommands;
}

export function QuickBar(props: QuickBarProps) {
	const [local, others] = splitProps(props, ["commands", "class"]);
	// Prevent the editor from losing focus when clicking a toggle.
	const onMouseDown = (e: MouseEvent) => e.preventDefault();

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.tv_text_count}>共 {local.commands?.getWordCount() ?? 0} 字</div>
			<div class={clsx(classes.format_toggle_group)}>
				<Show when={local.commands} keyed>
					{(commands) => (
						<>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.title_toggle)}
								aria-pressed={commands.isHeadingActive()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleHeading()}
							/>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.center_toggle)}
								aria-pressed={commands.isCenterActive()}
								disabled={commands.isCenterDisabled()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleCenter()}
							/>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.list_toggle)}
								aria-pressed={commands.isListActive()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleList()}
							/>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.bold_toggle)}
								aria-pressed={commands.isBoldActive()}
								disabled={commands.isBoldDisabled()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleBold()}
							/>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.quote_toggle)}
								aria-pressed={commands.isBlockquoteActive()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleBlockquote()}
							/>
							<button
								type="button"
								class={clsx(classes.format_toggle, classes.gtasks_toggle)}
								aria-pressed={commands.isTaskListActive()}
								onMouseDown={onMouseDown}
								onClick={() => commands.toggleTaskList()}
							/>
						</>
					)}
				</Show>
			</div>
		</div>
	);
}
