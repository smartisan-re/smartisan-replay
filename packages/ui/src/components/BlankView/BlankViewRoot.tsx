import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface BlankViewRootProps extends JSX.HTMLAttributes<HTMLDivElement> {
	imageClass?: string;
	primaryHint: JSX.Element;
	secondaryHint?: JSX.Element;
	size?: "normal" | "small";
}

export function BlankViewRoot(props: BlankViewRootProps) {
	const [local, others] = splitProps(props, [
		"class",
		"imageClass",
		"primaryHint",
		"secondaryHint",
		"size",
	]);

	return (
		<div class={clsx(classes.root, local.class)} data-size={local.size ?? "normal"} {...others}>
			<div class={clsx(classes.empty_image, local.imageClass)} aria-hidden="true" />
			<div class={classes.empty_primary_hint}>{local.primaryHint}</div>
			<div class={classes.empty_secondary_hint}>{local.secondaryHint}</div>
		</div>
	);
}
