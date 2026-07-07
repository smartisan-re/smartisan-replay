import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppBriefProps extends JSX.HTMLAttributes<HTMLDivElement> {
	content: JSX.Element;
}

export default function AppBrief(props: AppBriefProps) {
	const [local, others] = splitProps(props, ["content", "class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<h4 class={classes.tv_brief_hint}>简介</h4>
			<hr class={classes.line_view2} />
			<p class={classes.tv_desc}>{local.content}</p>
		</div>
	);
}
