import { Link } from "@sos/app-app-store/router.api.ts";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppItemProps extends JSX.HTMLAttributes<HTMLAnchorElement> {
	app: {
		id: string;
		icon: string;
		name: string;
		brief: string;
	};
}

export default function AppItem(props: AppItemProps) {
	const [local, others] = splitProps(props, ["app", "class"]);

	return (
		<Link
			href={{ to: "/community/:appId", params: { appId: local.app.id } }}
			class={clsx(classes.root, local.class)}
			{...others}
		>
			<img src={local.app.icon} class={classes.iv_icon} loading="lazy" />
			<div>
				<h4 class={classes.tv_name}>{local.app.name}</h4>
				<p class={classes.tv_brief}>{local.app.brief}</p>
				<hr class={classes.tv_bottom_space} />
			</div>

			<div class={classes.app_status_view}>查看</div>
		</Link>
	);
}
