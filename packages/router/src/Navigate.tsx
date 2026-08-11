import {
	Navigate as SolidNavigate,
	type NavigateOptions,
	type NavigateProps as SolidNavigateProps,
} from "@solidjs/router";
import { createMemo, splitProps } from "solid-js";
import type {
	AnyRouteContract,
	RouteDestination,
	RouteLocation,
	RouteNavigator,
	RouteState,
} from "./types.ts";
import { buildHref, type SerializableRouteTarget } from "./utils/buildHref.ts";

export interface NavigateProps<Route extends AnyRouteContract> {
	route: Route;
	href:
		| RouteDestination<Route>
		| ((args: {
				navigate: RouteNavigator<Route>;
				location: RouteLocation<Route>;
		  }) => RouteDestination<Route>);
	state?: RouteState<Route>;
}

export function Navigate<const Contract extends AnyRouteContract>(
	props: NavigateProps<Contract>,
): null;
export function Navigate(props: unknown) {
	const runtimeProps = props as Omit<SolidNavigateProps, "href"> & {
		href:
			| SerializableRouteTarget
			| ((
					args: Parameters<Exclude<SolidNavigateProps["href"], string>>[0],
			  ) => SerializableRouteTarget);
		route?: AnyRouteContract;
	};
	const [, others] = splitProps(runtimeProps, ["route", "href"]);
	const href = createMemo(() => {
		const value = runtimeProps.href;
		if (typeof value !== "function") {
			return buildHref(value);
		}

		return (args: Parameters<typeof value>[0]) => {
			const destination = value({
				...args,
				navigate: ((to: number | SerializableRouteTarget, options?: Partial<NavigateOptions>) => {
					if (typeof to === "number") return args.navigate(to);
					return args.navigate(buildHref(to), options);
				}) as unknown as typeof args.navigate,
			});

			return buildHref(destination);
		};
	});

	return <SolidNavigate {...(others as unknown as SolidNavigateProps)} href={href()} />;
}
