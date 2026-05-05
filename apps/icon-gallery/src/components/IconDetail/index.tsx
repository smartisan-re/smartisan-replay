import type { Icon } from "@sos/app-icon-gallery/utils/icon-shared.ts";
import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface IconDetailProps extends JSX.HTMLAttributes<HTMLDivElement> {
	icon: Icon;
	onClose: () => void;
}

export default function IconDetail(props: IconDetailProps) {
	const [local, others] = splitProps(props, ["icon", "onClose", "class"]);
	return (
		<div class={classes.root}>
			<div class={classes.fl_first_recommend_title_container}>
				<div></div>
				<h3 class={classes.tv_first_recommend_title}>{local.icon.name}</h3>
				<div>
					<button
						type="button"
						class={classes.closeButton}
						onClick={() => {
							local.onClose();
						}}
					/>
				</div>
			</div>

			<div class={clsx(classes.detail_panel, local.class)} {...others}>
				<div class={classes.tv_item_app_detail_header}>
					<img src={local.icon.src} alt={local.icon.name} class={classes.iv_logo} />
					<div>
						<h4 class={classes.tv_name}>{local.icon.name}</h4>
					</div>
				</div>
				<div class={classes.iconVariantList}>
					<For each={local.icon.variants}>
						{(variant) => (
							<div class={classes.iconVariantItem}>
								<img src={variant.src} alt={local.icon.name} loading="lazy" />
								<div>{variant.comment}</div>
							</div>
						)}
					</For>
				</div>
			</div>
		</div>
	);
}
