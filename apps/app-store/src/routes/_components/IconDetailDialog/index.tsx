import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import type { Icon } from "@sos/app-app-store/utils/icon-shared.ts";
import { Dialog } from "@sos/ui/primitive";
import { For } from "solid-js";
import classes from "./index.module.scss";

interface IconDetailDialogProps {
	icon: Icon;
	onClose: () => void;
}

export default function IconDetailDialog(props: IconDetailDialogProps) {
	return (
		<Dialog.Root
			open={true}
			onOpenChange={(open) => {
				if (!open) props.onClose();
			}}
		>
			<Dialog.Portal>
				<Dialog.Backdrop class={classes.backdrop} />
				<Dialog.Popup class={classes.popup}>
					<div class={classes.fl_first_recommend_title_container}>
						<div></div>
						<Dialog.Title class={classes.tv_first_recommend_title}>{props.icon.name}</Dialog.Title>
						<div>
							<Dialog.Close type="button" class={classes.closeButton} aria-label="关闭" />
						</div>
					</div>

					<div class={classes.detail_panel}>
						<AppDetailHeader app={{ icon: props.icon.src, name: props.icon.name }} />

						<div class={classes.iconVariantList}>
							<For each={props.icon.variants}>
								{(variant) => (
									<div class={classes.iconVariantItem}>
										<img src={variant.src} alt={props.icon.name} loading="lazy" />
										<div>{variant.comment}</div>
									</div>
								)}
							</For>
						</div>
					</div>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	);
}
