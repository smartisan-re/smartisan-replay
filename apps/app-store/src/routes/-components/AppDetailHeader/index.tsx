import clsx from "clsx";
import { type JSX, Show, splitProps } from "solid-js";
import classes from "./index.module.scss";

interface AppImagesProps extends JSX.HTMLAttributes<HTMLDivElement> {
	app: {
		icon: string;
		name: string;
		author?: string;
		authorUrl?: string;
		url?: string;
	};
}

export default function AppDetailHeader(props: AppImagesProps) {
	const [local, others] = splitProps(props, ["app", "class"]);

	return (
		<div class={clsx(classes.root, local.class)} {...others}>
			<img src={local.app.icon} alt={local.app.name} class={classes.iv_logo} />
			<div>
				<h4 class={classes.tv_name}>{local.app.name}</h4>
				<Show when={local.app.author}>
					<a href={local.app.authorUrl} target="_blank" class={classes.tv_company}>
						{local.app.author}
					</a>
				</Show>
			</div>
			<Show when={local.app.url}>
				<a href={local.app.url} target="_blank" class={classes.appStatusLay}>
					下载
				</a>
			</Show>
		</div>
	);
}
