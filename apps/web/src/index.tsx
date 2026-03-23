import "./styles/reset.css";
import "./index.scss";
import { Route, Router } from "@solidjs/router";
import NoteApp from "@workspace-app/note";
import noteAppStyle from "@workspace-app/note/index.css?inline";
/* @refresh reload */
import { render } from "solid-js/web";
import { System } from "@/apps/System";

const root = document.getElementById("root");

render(
	() => (
		<Router>
			<Route path="/" component={System} />
			<Route
				path="/app/note"
				component={() => (
					<>
						<style>{noteAppStyle}</style>
						<NoteApp />
					</>
				)}
			/>
		</Router>
	),
	root!,
);
