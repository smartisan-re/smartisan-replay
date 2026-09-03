import { defineRoute } from "@sos/router";

export const route = defineRoute({ path: "/groups", to: "/contacts/groups" });

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		contactGroups: typeof route;
	}
}

export default function ContactGroupsPage() {
	return null;
}
