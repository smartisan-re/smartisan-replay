import { MemoryRouter, Navigate, Route } from "@solidjs/router";
import NotFound from "@sos/app-note/routes/NotFound.tsx";
import RootLayout from "./routes/__root";
import NotesLayout from "./routes/notes/route.tsx";

export default function AppRouter() {
	return (
		<MemoryRouter root={RootLayout}>
			<Route path="/" component={() => <Navigate href="/notes" />} />
			<Route path="/notes/:noteId?" component={NotesLayout} />
			<Route path="*" component={NotFound} />
		</MemoryRouter>
	);
}
