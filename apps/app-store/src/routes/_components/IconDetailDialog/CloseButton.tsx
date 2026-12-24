import { useRender } from "@sos/ui";
import clsx from "clsx";
import { splitProps } from "solid-js";
import classes from "./index.module.scss";

export function CloseButton(props: useRender.ComponentProps<"button">) {
	const [local, others] = splitProps(props, ["render", "class", "ref", "children"]);
	return useRender({
		get render() {
			return local.render ?? "button";
		},
		get class() {
			return clsx(classes.closeButton, local.class);
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: { type: "button", "aria-label": "关闭", ...others },
	})();
}
