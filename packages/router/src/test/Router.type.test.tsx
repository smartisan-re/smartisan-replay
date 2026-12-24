import { defineRoute } from "../defineRoute.ts";
import {
	useHash,
	useHref,
	useNavigate,
	useParams,
	usePreloadRoute,
	useResolvedPath,
	useSearchParams,
} from "../hooks/index.ts";
import { Link } from "../Link.tsx";
import { MemoryRouter } from "../MemoryRouter.tsx";
import { redirect } from "../redirect.ts";
import type { RouterApi } from "../registry.ts";
import { Route, type RouteProps } from "../Route.tsx";
// Compile-only contract test. `@ts-expect-error` cases ensure invalid route calls stay rejected.
import { RouterHost } from "../RouterHost/index.ts";

const DetailRoute = defineRoute({
	path: "/:itemId?",
	to: "/groups/:groupId/items/:itemId?",
}).withTypes<{
	search: { tab?: "info" | "history" };
	hash: "overview" | "details";
	state: { source: "list" };
}>();

const SettingsRoute = defineRoute("/settings");

interface TestRouteRegistry {
	detail: typeof DetailRoute;
	settings: typeof SettingsRoute;
}

declare const routerApi: RouterApi<TestRouteRegistry>;

// @ts-expect-error The wrapper only exposes `preload`; Solid Router's legacy `load` alias is hidden.
const legacyLoadProps: RouteProps<typeof DetailRoute> = { route: DetailRoute, load: () => null };

// @ts-expect-error `rootLoad` is not exposed; use `rootPreload`.
const legacyRootLoadProps: Parameters<typeof MemoryRouter>[0] = { rootLoad: () => null };

const legacyRouteDefinitionProps: Parameters<typeof MemoryRouter>[0] = {
	// @ts-expect-error Object route definitions can expose Solid Router's legacy `load` field.
	children: { path: "/settings", load: () => null },
};

// @ts-expect-error Links only accept structured route targets.
const legacyStringLink = Link({ route: SettingsRoute, href: "/settings" });

function Typecheck() {
	const routerHostRootProps = {
		activeScopeId: "note-window",
	} satisfies RouterHost.Root.Props;
	const params = useParams(DetailRoute);
	const [searchParams, setSearchParams] = useSearchParams(DetailRoute);
	const hash = useHash(DetailRoute);
	const navigate = useNavigate(DetailRoute);
	const preloadRoute = usePreloadRoute(DetailRoute);
	const routeHref = useHref(DetailRoute, () => ({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
	}));
	const routeResolvedPath = useResolvedPath(DetailRoute, () => ({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group", itemId: "item" },
	}));
	const currentMatches = routerApi.useCurrentMatches();
	const registeredHref = routerApi.useHref(() => ({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
	}));
	const registeredHash = routerApi.useHash("/groups/:groupId/items/:itemId?");
	const registeredLocation = routerApi.useLocation("/groups/:groupId/items/:itemId?");
	const registeredParams = routerApi.useParams("/groups/:groupId/items/:itemId?");
	const [registeredSearch, setRegisteredSearch] = routerApi.useSearchParams(
		"/groups/:groupId/items/:itemId?",
	);
	const registeredTargetHref = routerApi.useHref(() => ({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		search: { tab: "info" },
	}));
	const registeredNavigate = routerApi.useNavigate();
	const registeredPreloadRoute = routerApi.usePreloadRoute();
	const registeredResolvedPath = routerApi.useResolvedPath(() => ({ to: "/settings" }));
	const registeredTargetResolvedPath = routerApi.useResolvedPath(() => ({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		hash: "details",
	}));
	const registeredMatch = routerApi.useMatch(() => "/groups/:groupId/items/:itemId?");
	params.groupId satisfies string;
	params.itemId satisfies string | undefined;
	searchParams.tab satisfies "info" | "history" | undefined;
	hash() satisfies "overview" | "details" | undefined;
	registeredHash() satisfies "overview" | "details" | undefined;
	registeredLocation.state satisfies Readonly<Partial<{ source: "list" }>> | null;
	registeredLocation.query.tab satisfies "info" | "history" | undefined;
	registeredParams.groupId satisfies string;
	registeredParams.itemId satisfies string | undefined;
	registeredSearch.tab satisfies "info" | "history" | undefined;
	for (const match of currentMatches()) {
		if (match.pattern === "/groups/:groupId/items/:itemId?") {
			match.route.pattern satisfies "/groups/:groupId/items/:itemId?";
			match.route.originalPath satisfies "/:itemId?";
			match.params.groupId satisfies string;
			match.params.itemId satisfies string | undefined;
			// @ts-expect-error The detail match only exposes its declared params.
			void match.params.unknown;
		} else if (match.pattern === "/settings") {
			match.route.pattern satisfies "/settings";
			match.route.originalPath satisfies "/settings";
			// @ts-expect-error The settings route does not declare path params.
			void match.params.groupId;
		}
	}
	registeredHref satisfies import("solid-js").Accessor<string | undefined>;
	registeredTargetHref satisfies import("solid-js").Accessor<string | undefined>;
	routeHref satisfies import("solid-js").Accessor<string | undefined>;
	routeResolvedPath satisfies import("solid-js").Accessor<string | undefined>;
	registeredResolvedPath satisfies import("solid-js").Accessor<string | undefined>;
	registeredTargetResolvedPath satisfies import("solid-js").Accessor<string | undefined>;
	setSearchParams({ tab: "history" });
	setRegisteredSearch({ tab: "info" }, { state: { source: "list" } });

	navigate(
		{
			to: "/groups/:groupId/items/:itemId?",
			params: { groupId: "group", itemId: "item" },
			search: { tab: "history" },
		},
		{ state: { source: "list" } },
	);
	registeredNavigate({ to: "/settings" });
	registeredNavigate(
		{
			to: "/groups/:groupId/items/:itemId?",
			params: { groupId: "group" },
			search: { tab: "info" },
			hash: "overview",
		},
		{ state: { source: "list" } },
	);
	preloadRoute({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		search: { tab: "history" },
	});
	registeredPreloadRoute({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		hash: "overview",
	});
	void routerApi.redirect(
		{
			to: "/groups/:groupId/items/:itemId?",
			params: { groupId: "group" },
		},
		{ status: 307 },
	);
	void redirect(
		DetailRoute,
		{
			to: "/groups/:groupId/items/:itemId?",
			params: { groupId: "group" },
			hash: "details",
		},
		{ status: 307 },
	);
	void routerApi.redirect(
		{
			to: "/groups/:groupId/items/:itemId?",
			params: { groupId: "group" },
			search: { tab: "info" },
		},
		{ status: 307 },
	);
	registeredMatch()?.params.groupId satisfies string | undefined;

	// @ts-expect-error Route params are inferred from the full `to` pattern.
	void params.unknown;
	// @ts-expect-error Route-scoped navigation does not accept assembled URL strings.
	navigate("/groups/group/items");
	// @ts-expect-error The destination must belong to this route contract.
	navigate({ to: "/other" });
	// @ts-expect-error Search keys come from the manually declared route types.
	setSearchParams({ page: 1 });
	// @ts-expect-error Search values preserve their declared literal union.
	setSearchParams({ tab: "other" });
	// @ts-expect-error Typed search params remain strings rather than coercing numbers.
	setSearchParams({ tab: 1 });
	navigate(
		{ to: "/groups/:groupId/items/:itemId?", params: { groupId: "group" } },
		{
			// @ts-expect-error Navigation state comes from the manually declared route types.
			state: { source: "other" },
		},
	);
	// @ts-expect-error App-scoped navigation does not accept assembled URL strings.
	registeredNavigate("/groups/group/items");
	// @ts-expect-error Scoped router APIs reject destinations outside their registry.
	registeredNavigate({ to: "/other" });
	// @ts-expect-error App-scoped useHref does not accept assembled URL strings.
	routerApi.useHref(() => "/groups/group/items");
	// @ts-expect-error App-scoped useResolvedPath does not accept assembled URL strings.
	routerApi.useResolvedPath(() => "/groups/group/items");
	// @ts-expect-error Structured useHref requires the matching route params.
	routerApi.useHref(() => ({ to: "/groups/:groupId/items/:itemId?" }));
	// @ts-expect-error Structured preload rejects destinations outside its registry.
	registeredPreloadRoute({ to: "/other" });
	// @ts-expect-error App-scoped redirect does not accept assembled URL strings.
	void routerApi.redirect("/groups/group/items");
	// @ts-expect-error Scoped redirect rejects destinations outside its registry.
	void routerApi.redirect({ to: "/other" });
	// @ts-expect-error Structured redirect validates search against its route.
	void routerApi.redirect({ to: "/settings", search: { tab: "info" } });
	registeredNavigate(
		{ to: "/groups/:groupId/items/:itemId?", params: { groupId: "group" } },
		{
			// @ts-expect-error Scoped router APIs select state from the destination route.
			state: { source: "other" },
		},
	);
	// @ts-expect-error Scoped useMatch only accepts registered route patterns.
	routerApi.useMatch(() => "/other");
	// @ts-expect-error Scoped useHash only accepts registered route patterns.
	routerApi.useHash("/other");
	// @ts-expect-error Scoped useParams only accepts registered route patterns.
	routerApi.useParams("/other");
	// @ts-expect-error Scoped useSearchParams only accepts registered route patterns.
	routerApi.useSearchParams("/other");
	// @ts-expect-error Scoped useLocation only accepts registered route patterns.
	routerApi.useLocation("/other");
	// @ts-expect-error Registry-scoped search setters preserve declared values.
	setRegisteredSearch({ tab: "other" });
	// @ts-expect-error Registry-scoped search setter options preserve route state.
	setRegisteredSearch({ tab: "info" }, { state: { source: "other" } });
	// @ts-expect-error Required path params must be provided.
	registeredNavigate({ to: "/groups/:groupId/items/:itemId?" });
	// @ts-expect-error Search keys come from the matching route contract.
	registeredNavigate({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		search: { page: 1 },
	});
	// @ts-expect-error Hash values come from the matching route contract.
	registeredNavigate({
		to: "/groups/:groupId/items/:itemId?",
		params: { groupId: "group" },
		hash: "unknown",
	});
	// @ts-expect-error Routes without a search declaration reject search values.
	registeredNavigate({ to: "/settings", search: { tab: "info" } });
	// @ts-expect-error App-scoped Link does not accept assembled URL strings.
	routerApi.Link({ href: "/groups/group/items" });
	// @ts-expect-error App-scoped Navigate does not accept assembled URL strings.
	routerApi.Navigate({ href: "/groups/group/items" });

	return (
		<>
			<RouterHost.Root
				{...routerHostRootProps}
				ref={(routerHost) => {
					routerHost satisfies RouterHost.Root.Handle;
					routerHost.push("note-window", "/notes/a");
					// @ts-expect-error Scope activation is controlled by the activeScopeId prop.
					routerHost.setActiveScope("note-window");
				}}
				onInitialScope={(scopeKey) => scopeKey satisfies string | undefined}
			>
				<RouterHost.Scope scopeId="note-window" scopeKey="note" initialHref="/notes/a">
					<MemoryRouter />
				</RouterHost.Scope>
			</RouterHost.Root>
			<Route
				route={DetailRoute}
				preload={({ params: preloadParams }) => preloadParams.groupId}
				component={(props) => {
					props.data satisfies string;

					return (
						<Link
							route={DetailRoute}
							href={{
								to: "/groups/:groupId/items/:itemId?",
								params: {
									groupId: props.params.groupId,
									itemId: props.params.itemId,
								},
							}}
						>
							Detail
						</Link>
					);
				}}
			/>
			<Link
				route={DetailRoute}
				href={{
					to: "/groups/:groupId/items/:itemId?",
					params: { groupId: "group" },
					hash: "overview",
				}}
				state={{ source: "list" }}
			>
				Route-scoped structured detail
			</Link>
			<routerApi.Link
				href={{
					to: "/groups/:groupId/items/:itemId?",
					params: { groupId: "group" },
					search: { tab: "history" },
				}}
				state={{ source: "list" }}
			>
				Structured detail
			</routerApi.Link>
			<routerApi.Navigate
				href={{
					to: "/groups/:groupId/items/:itemId?",
					params: { groupId: "group" },
					hash: "details",
				}}
				state={{ source: "list" }}
			/>
		</>
	);
}

void Typecheck;
void legacyLoadProps;
void legacyRootLoadProps;
void legacyRouteDefinitionProps;
void legacyStringLink;
