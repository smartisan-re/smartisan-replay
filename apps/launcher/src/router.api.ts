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
import type {} from "./routes/page.tsx";

export interface LauncherRouteRegistry {}

type LauncherRouterApi = RouterApi<LauncherRouteRegistry>;

export const Link = SolidLink as unknown as LauncherRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as LauncherRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as LauncherRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as LauncherRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as LauncherRouterApi["useHash"];
export const useHref = solidUseHref as unknown as LauncherRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as LauncherRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as LauncherRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as LauncherRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as LauncherRouterApi["useParams"];
export const usePreloadRoute =
	solidUsePreloadRoute as unknown as LauncherRouterApi["usePreloadRoute"];
export const useResolvedPath =
	solidUseResolvedPath as unknown as LauncherRouterApi["useResolvedPath"];
export const useSearchParams =
	solidUseSearchParams as unknown as LauncherRouterApi["useSearchParams"];
