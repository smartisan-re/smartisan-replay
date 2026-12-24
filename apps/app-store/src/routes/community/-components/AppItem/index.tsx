import type { CommunityAppsMetadata } from "@sos/app-app-store/community-apps/types";
import { Link } from "@sos/app-app-store/router.api.ts";
import clsx from "clsx";
import { type ComponentProps, type JSX, Show, splitProps } from "solid-js";
import { Dynamic } from "solid-js/web";
import classes from "./index.module.scss";

interface AppItemProps extends JSX.HTMLAttributes<HTMLAnchorElement> {
	app: {
		id: string;
		icon: string;
		authorPhoto?: string;
		name: string;
		brief: string;
		url?: string;
		images?: CommunityAppsMetadata["images"];
		description?: JSX.Element;
	};
}

export default function AppItem(props: AppItemProps) {
	const [local, others] = splitProps(props, ["app", "class"]);

	const ItemExternalLink = (props: JSX.HTMLAttributes<HTMLAnchorElement>) => (
		<a
			href={local.app.url}
			target="_blank"
			class={clsx(classes.root, local.class)}
			{...others}
			{...props}
		/>
	);

	const ItemDetailLink = (props: Omit<ComponentProps<typeof Link>, "href">) => (
		<Link
			href={{ to: "/community/:appId", params: { appId: local.app.id } }}
			class={clsx(classes.root, local.class)}
			{...others}
			{...props}
		/>
	);

	return (
		<Dynamic
			component={local.app.description || local.app.images ? ItemDetailLink : ItemExternalLink}
		>
			<div
				class={classes.iconContainer}
				classList={{
					[classes.iconWithAuthor as string]: !!local.app.authorPhoto,
				}}
			>
				<img src={local.app.icon} class={classes.iv_icon} loading="lazy" />
				<Show when={local.app.authorPhoto}>
					<img src={local.app.authorPhoto} class={classes.authorPhoto} loading="lazy" />
				</Show>
			</div>
			<div>
				<h4 class={classes.tv_name}>{local.app.name}</h4>
				<p class={classes.tv_brief}>{local.app.brief}</p>
				<hr class={classes.tv_bottom_space} />
			</div>

			<div class={classes.app_status_view}>查看</div>
		</Dynamic>
	);
}
