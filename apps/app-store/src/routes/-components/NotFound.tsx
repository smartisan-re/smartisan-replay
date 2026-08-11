import { defineRoute } from "@sos/router";

export const route = defineRoute("*");

export default function NotFound() {
	return <div style={{ padding: "24px" }}>页面不存在</div>;
}
