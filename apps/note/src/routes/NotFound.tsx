import { defineRoute } from "@sos/router";

export const route = defineRoute("*");

export default function NotFound() {
	return <div />;
}
