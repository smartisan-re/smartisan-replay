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
import type {} from "./routes/alarm/page.tsx";
import type {} from "./routes/layout.tsx";
import type {} from "./routes/page.tsx";
import type {} from "./routes/stopwatch/page.tsx";
import type {} from "./routes/timer/page.tsx";
import type {} from "./routes/worldclock/page.tsx";

export interface ClockRouteRegistry {}

type ClockRouterApi = RouterApi<ClockRouteRegistry>;

export const Link = SolidLink as unknown as ClockRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as ClockRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as ClockRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as ClockRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as ClockRouterApi["useHash"];
export const useHref = solidUseHref as unknown as ClockRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as ClockRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as ClockRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as ClockRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as ClockRouterApi["useParams"];
export const usePreloadRoute = solidUsePreloadRoute as unknown as ClockRouterApi["usePreloadRoute"];
export const useResolvedPath = solidUseResolvedPath as unknown as ClockRouterApi["useResolvedPath"];
export const useSearchParams = solidUseSearchParams as unknown as ClockRouterApi["useSearchParams"];
