import "./index.scss";
import * as Tnt from "@sos/app-tnt";
import { SystemProvider } from "@sos/app/system";
/* @refresh reload */
import { render } from "solid-js/web";
import { apps } from "./apps.ts";

const root = document.getElementById("root");

render(
	() => (
		<SystemProvider apps={apps}>
			<Tnt.App />
		</SystemProvider>
	),
	root!,
);
