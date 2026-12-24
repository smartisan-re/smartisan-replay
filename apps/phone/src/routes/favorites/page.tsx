import { defineRoute } from "@sos/router";

export const route = defineRoute("/favorites");

declare module "@sos/app-phone/router.api.ts" {
	interface PhoneRouteRegistry {
		favorites: typeof route;
	}
}

export default function FavoritesPage() {
	return null;
}
