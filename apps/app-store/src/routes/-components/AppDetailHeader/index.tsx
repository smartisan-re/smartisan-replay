import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppImagesProps extends JSX.HTMLAttributes<HTMLDivElement> {
	icon: string;
	name: string;
}

export default function AppDetailHeader(props: AppImagesProps) {
	const [local, others] = splitProps(props, ["icon", "name", "class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<img src={local.icon} alt={local.name} class={classes.iv_logo} />
			<div>
				<h4 class={classes.tv_name}>{local.name}</h4>
			</div>
		</div>
	);
}
