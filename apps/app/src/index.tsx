import "./index.scss";
import * as Tnt from "@sos/app-tnt";
import { SystemProvider } from "@sos/app/system";
/* @refresh reload */
import { render } from "solid-js/web";
import { apps } from "./apps.ts";
import BrowserCompatibilityPrompt from "./components/BrowserCompatibilityPrompt";

const root = document.getElementById("root")!;

render(
	() => (
		<SystemProvider apps={apps}>
			<Tnt.App />
			<BrowserCompatibilityPrompt container={root} />
		</SystemProvider>
	),
	root,
);
