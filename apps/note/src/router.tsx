import { builtinNoteDocuments } from "@sos/app-note/documents";
import { Navigate } from "@sos/app-note/router.api.ts";
import NotFound, { route as notFoundRoute } from "@sos/app-note/routes/NotFound.tsx";
import { defineRoute, MemoryRouter, Route } from "@sos/router";
import RootLayout from "./routes/__root";
import NotesLayout, { route as notesRoute } from "./routes/notes/route.tsx";

const rootRoute = defineRoute("/");

declare module "@sos/app-note/router.api.ts" {
	interface NoteRouteRegistry {
		root: typeof rootRoute;
	}
}

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route
				route={rootRoute}
				component={() => (
					<Navigate
						href={{ to: "/notes/:noteId?", params: { noteId: builtinNoteDocuments[0]!.id } }}
					/>
				)}
			/>
			<Route route={notesRoute} component={NotesLayout} />
			<Route route={notFoundRoute} component={NotFound} />
		</MemoryRouter>
	);
}
