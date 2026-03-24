import type { JSX } from "solid-js";
import classes from "./index.module.css";

export default function DrawableDockWinMultiIcon(props: JSX.HTMLAttributes<HTMLDivElement>) {
	return <div class={classes.root} {...props} />;
}
