import "./index.scss";
import { Route, Router } from "@solidjs/router";
import NoteApp from "@sos/app-note";
import TntApp from "@sos/app-tnt";
/* @refresh reload */
import { render } from "solid-js/web";

const root = document.getElementById("root");

render(
	() => (
		<Router explicitLinks>
			<Route path="/" component={TntApp} />
			<Route path="/app/note" component={() => <NoteApp />} />
		</Router>
	),
	root!,
);
