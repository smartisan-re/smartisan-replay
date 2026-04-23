import "./index.scss";
import { Route, Router } from "@solidjs/router";
import NoteApp from "@workspace-apps/note";
/* @refresh reload */
import { render } from "solid-js/web";
import { System } from "@/components/System";

const root = document.getElementById("root");

render(
	() => (
		<Router>
			<Route path="/" component={System} />
			<Route
				path="/app/note"
				component={() => (
					<>
						<NoteApp />
					</>
				)}
			/>
		</Router>
	),
	root!,
);
