import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppImagesProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export default function AppImages(props: AppImagesProps) {
	const [local, others] = splitProps(props, ["class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<For each={Array.from({ length: 5 })}>
				{() => (
					<div class={classes.recycler_view_image}>
						<div class={classes.iv_image}></div>
					</div>
				)}
			</For>
		</div>
	);
}
