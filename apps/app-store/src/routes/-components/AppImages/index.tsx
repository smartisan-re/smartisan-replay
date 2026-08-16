import type { CommunityAppsMetadata } from "@sos/app-app-store/community-apps/types";
import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppImagesProps extends JSX.HTMLAttributes<HTMLDivElement> {
	images: NonNullable<CommunityAppsMetadata["images"]>;
}

export default function AppImages(props: AppImagesProps) {
	const [local, others] = splitProps(props, ["class", "images"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<div class={classes.scrollAreaViewport}>
				<For each={local.images}>
					{(image) => (
						<div class={classes.recycler_view_image}>
							<img
								src={image.src}
								width={image.width}
								height={image.height}
								alt=""
								loading="lazy"
								class={classes.iv_image}
								style={{
									"aspect-ratio": `${image.width} / ${image.height}`,
								}}
							/>
						</div>
					)}
				</For>
			</div>
		</div>
	);
}
