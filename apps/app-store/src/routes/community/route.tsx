import { defineRoute } from "@sos/router";
import { type JSX } from "solid-js";

export const route = defineRoute("/community");

declare module "@sos/app-app-store/router.api.ts" {
	interface AppStoreRouteRegistry {
		community: typeof route;
	}
}

interface CommunityLayoutProps {
	children?: JSX.Element;
}

export default function CommunityLayout(props: CommunityLayoutProps): JSX.Element {
	return props.children;
}
