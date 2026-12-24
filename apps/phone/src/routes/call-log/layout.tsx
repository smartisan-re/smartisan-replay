import { defineRoute } from "@sos/router";
import type { JSX } from "solid-js";

export const route = defineRoute("/call-log");

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		callLog: typeof route;
	}
}

interface CallLogLayoutProps {
	children?: JSX.Element;
}

export default function CallLogLayout(props: CallLogLayoutProps) {
	return props.children;
}
