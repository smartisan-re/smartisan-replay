import { useRender } from "@sos/ui";
import clsx from "clsx";
import { splitProps } from "solid-js";
import classes from "./index.module.scss";

export function Title(props: useRender.ComponentProps<"h2">) {
	const [local, others] = splitProps(props, ["render", "class", "ref", "children"]);
	return useRender({
		get render() {
			return local.render ?? "h2";
		},
		get class() {
			return clsx(classes.tv_first_recommend_title, local.class);
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: others,
	})();
}
