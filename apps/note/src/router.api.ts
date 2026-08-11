import {
	Link as SolidLink,
	Navigate as SolidNavigate,
	redirect as solidRedirect,
	useCurrentMatches as solidUseCurrentMatches,
	useHash as solidUseHash,
	useHref as solidUseHref,
	useLocation as solidUseLocation,
	useMatch as solidUseMatch,
	useNavigate as solidUseNavigate,
	useParams as solidUseParams,
	usePreloadRoute as solidUsePreloadRoute,
	useResolvedPath as solidUseResolvedPath,
	useSearchParams as solidUseSearchParams,
	type RouterApi,
} from "@sos/router";
// Include route-local registry augmentations without creating runtime page imports.
import type {} from "./routes/notes/route.tsx";

export interface NoteRouteRegistry {}

type NoteRouterApi = RouterApi<NoteRouteRegistry>;

export const Link = SolidLink as unknown as NoteRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as NoteRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as NoteRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as NoteRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as NoteRouterApi["useHash"];
export const useHref = solidUseHref as unknown as NoteRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as NoteRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as NoteRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as NoteRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as NoteRouterApi["useParams"];
export const usePreloadRoute = solidUsePreloadRoute as unknown as NoteRouterApi["usePreloadRoute"];
export const useResolvedPath = solidUseResolvedPath as unknown as NoteRouterApi["useResolvedPath"];
export const useSearchParams = solidUseSearchParams as unknown as NoteRouterApi["useSearchParams"];
