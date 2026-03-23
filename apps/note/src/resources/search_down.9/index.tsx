import type { JSX } from "solid-js";
import classes from "./index.module.css";

export default function NpSearchDown(props: JSX.HTMLAttributes<HTMLDivElement>) {
	return <div class={classes.root} {...props} />;
}
