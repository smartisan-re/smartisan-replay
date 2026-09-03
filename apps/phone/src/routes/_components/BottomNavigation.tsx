import { Link, useCurrentMatches } from "@sos/app-phone/router.api.ts";
import { BottomBar } from "@sos/ui";
import clsx from "clsx";
import { For, type JSX, splitProps } from "solid-js";
import classes from "./BottomNavigation.module.scss";

type RoutePattern = ReturnType<ReturnType<typeof useCurrentMatches>>[number]["pattern"];

interface NavigationItem {
	to: RoutePattern;
	label: string;
	iconClass: string | undefined;
}

const navigationItems = [
	{ to: "/call-log", label: "通话记录", iconClass: classes.recentIcon },
	{ to: "/contacts", label: "联系人", iconClass: classes.contactsIcon },
	{ to: "/dialpad", label: "拨号", iconClass: classes.dialpadIcon },
	{ to: "/favorites", label: "收藏", iconClass: classes.favoritesIcon },
] as const satisfies readonly NavigationItem[];

type LinkRenderProps = Omit<JSX.AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

interface BottomNavigationProps extends JSX.HTMLAttributes<HTMLElement> {}

export default function BottomNavigation(props: BottomNavigationProps) {
	const [local, others] = splitProps(props, ["class"]);
	const currentMatches = useCurrentMatches();
	const routeMatched = (pattern: RoutePattern) =>
		currentMatches().some((match) => match.pattern === pattern);

	return (
		<BottomBar.Root class={clsx(classes.root, local.class)} aria-label="电话主导航" {...others}>
			<For each={navigationItems}>
				{(item) => {
					return (
						<BottomBar.Item
							render={(props) => (
								<Link {...(props as unknown as LinkRenderProps)} href={{ to: item.to }} />
							)}
							iconProps={{ class: item.iconClass }}
							label={item.label}
							selected={routeMatched(item.to)}
						/>
					);
				}}
			</For>
		</BottomBar.Root>
	);
}
