import { defineRoute } from "@sos/router";

export const route = defineRoute({ path: "/", to: "/call-log" });

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		callLogIndex: typeof route;
	}
}

export default function CallLogPage() {
	return null;
}
