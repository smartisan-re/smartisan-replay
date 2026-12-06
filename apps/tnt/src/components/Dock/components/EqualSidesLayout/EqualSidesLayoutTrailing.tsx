import { useRender } from "@sos/ui";
import { splitProps } from "solid-js";
import classes from "./index.module.scss";

export function EqualSidesLayoutTrailing(props: useRender.ComponentProps<"div">) {
	const [local, others] = splitProps(props, ["render", "children"]);
	return useRender({
		get render() {
			return local.render ?? "div";
		},
		class: classes.trailing,
		get children() {
			return local.children;
		},
		props: others,
	})();
}
