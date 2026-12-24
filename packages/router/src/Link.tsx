import { A, type AnchorProps, useNavigate } from "@solidjs/router";
import { createMemo, splitProps, type JSX } from "solid-js";
import type { AnyRouteContract, RouteDestination, RouteState } from "./types.ts";
import { buildHref, type SerializableRouteTarget } from "./utils/buildHref.ts";
import { callHandler } from "./utils/callHandler.ts";

export type LinkProps<Route extends AnyRouteContract> = Omit<AnchorProps, "href" | "state"> & {
	route: Route;
	href: RouteDestination<Route>;
	state?: RouteState<Route>;
};

/**
 * 保留 Solid Router 的 <A> 渲染和激活态逻辑,但在组件本地完成导航,
 * 避免同级 MemoryRouter 也消费同一次点击事件。
 */
export function Link<const Route extends AnyRouteContract>(props: LinkProps<Route>): JSX.Element;
export function Link(
	props: Omit<AnchorProps, "href"> & {
		href: SerializableRouteTarget;
		route?: AnyRouteContract;
	},
) {
	const navigate = useNavigate();
	const [local, others] = splitProps(props, [
		"route",
		"href",
		"noScroll",
		"onClick",
		"replace",
		"state",
	]);
	const href = createMemo(() => buildHref(local.href));

	return (
		<A
			{...others}
			href={href()}
			noScroll={local.noScroll}
			replace={local.replace}
			state={local.state}
			onClick={(event) => {
				if (
					callHandler(event, local.onClick) ||
					event.button !== 0 ||
					event.metaKey ||
					event.altKey ||
					event.ctrlKey ||
					event.shiftKey
				) {
					return;
				}

				const anchor = event.currentTarget;
				const rel = (anchor.getAttribute("rel") || "").split(/\s+/);
				if (anchor.target || anchor.hasAttribute("download") || rel.includes("external")) {
					return;
				}

				const url = new URL(anchor.href, document.baseURI);
				if (url.origin !== window.location.origin) {
					return;
				}

				event.preventDefault();
				event.stopPropagation();
				event.stopImmediatePropagation();

				navigate(`${url.pathname}${url.search}${url.hash}`, {
					resolve: false,
					replace: local.replace,
					scroll: !local.noScroll,
					state: local.state,
				});
			}}
		/>
	);
}
