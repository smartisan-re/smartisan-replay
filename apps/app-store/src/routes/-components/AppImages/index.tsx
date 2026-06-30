import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppImagesProps extends JSX.HTMLAttributes<HTMLDivElement> {
	images: string[];
}

export default function AppImages(props: AppImagesProps) {
	const [local, others] = splitProps(props, ["class", "images"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<For each={local.images}>
				{(image) => (
					<div class={classes.recycler_view_image}>
						<img src={image} alt="" class={classes.iv_image} loading="lazy" />
					</div>
				)}
			</For>
		</div>
	);
}
