import "./styles/reset.css";
import "./index.scss";
import { Route, Router } from "@solidjs/router";
/* @refresh reload */
import { render } from "solid-js/web";
import Note from "./apps/Note/index.tsx";
import { DesktopSystemUI } from "./system-apps/DesktopSystemUI/index.tsx";

const root = document.getElementById("root");

render(
	() => (
		<Router>
			<Route path="/" component={DesktopSystemUI} />
			<Route path="/app/note" component={Note} />
		</Router>
	),
	root!,
);
