import AppDetailHeader from "@sos/app-app-store/routes/-components/AppDetailHeader";
import type { Icon } from "@sos/app-app-store/utils/icon-shared.ts";
import { useRender } from "@sos/ui";
import clsx from "clsx";
import { type ComponentProps, For, Show, splitProps } from "solid-js";
import { CloseButton } from "./CloseButton.tsx";
import classes from "./index.module.scss";
import { MagnifyButton } from "./MagnifyButton.tsx";
import { Title } from "./Title.tsx";

interface IconDetailContentProps extends Omit<useRender.ComponentProps<"div">, "children"> {
	icon: Icon;
	titleProps?: useRender.ComponentProps<"h2">;
	closeButtonProps?: useRender.ComponentProps<"button">;
	withMagnifyButton?: boolean;
	magnifyButtonProps?: ComponentProps<typeof MagnifyButton>;
}

export function IconDetailContent(props: IconDetailContentProps) {
	const [local, others] = splitProps(props, [
		"icon",
		"render",
		"ref",
		"class",
		"titleProps",
		"closeButtonProps",
		"withMagnifyButton",
		"magnifyButtonProps",
	]);
	return useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return clsx(classes.content, local.class);
		},
		ref: local.ref,
		props: others,
		get children() {
			return (
				<>
					<div class={classes.fl_first_recommend_title_container}>
						<div />
						<Title {...local.titleProps}>{local.icon.name}</Title>
						<div class={classes.actions}>
							<Show when={local.withMagnifyButton}>
								<MagnifyButton {...local.magnifyButtonProps} />
							</Show>
							<CloseButton {...local.closeButtonProps} />
						</div>
					</div>
					<div class={classes.detail_panel}>
						<AppDetailHeader app={{ icon: local.icon.src, name: local.icon.name }} />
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
				</>
			);
		},
	})();
}
