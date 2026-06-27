import "./index.scss";
import { Route, Router } from "@solidjs/router";
import * as Tnt from "@sos/app-tnt";
/* @refresh reload */
import { render } from "solid-js/web";

const root = document.getElementById("root");

render(
	() => (
		<Router explicitLinks>
			<Route path="/" component={Tnt.App} />
		</Router>
	),
	root!,
);
