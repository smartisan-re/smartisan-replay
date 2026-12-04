import magnifierImage from "@sos/packages-icons/os_icons/com.smartisanos.quicksearch.png";
import { useRender } from "@sos/ui";
import clsx from "clsx";
import { mergeProps, type Ref, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface MagnifyButtonProps extends useRender.ComponentProps<"button"> {
	imageRef?: Ref<HTMLImageElement>;
}

export function MagnifyButton(props: MagnifyButtonProps) {
	const [local, others] = splitProps(props, ["render", "ref", "class", "children", "imageRef"]);
	return useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return clsx(classes.magnifyButton, local.class);
		},
		ref: local.ref,
		get children() {
			return (
				local.children ?? (
					<img
						ref={local.imageRef}
						src={magnifierImage}
						class={classes.magnifyButtonImage}
						alt=""
						draggable={false}
					/>
				)
			);
		},
		props: mergeProps({ type: "button" as const, "aria-label": "打开放大镜" }, others),
	})();
}
