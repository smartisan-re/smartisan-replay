import { defineRoute } from "@sos/router";

export const route = defineRoute({ path: "/missed", to: "/call-log/missed" });

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		missedCallLog: typeof route;
	}
}

export default function MissedCallLogPage() {
	return "/call-log/missed";
}
