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
import type {} from "./routes/[cityId]/page.tsx";

export interface WeatherRouteRegistry {}

type WeatherRouterApi = RouterApi<WeatherRouteRegistry>;

export const Link = SolidLink as unknown as WeatherRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as WeatherRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as WeatherRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as WeatherRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as WeatherRouterApi["useHash"];
export const useHref = solidUseHref as unknown as WeatherRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as WeatherRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as WeatherRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as WeatherRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as WeatherRouterApi["useParams"];
export const usePreloadRoute =
	solidUsePreloadRoute as unknown as WeatherRouterApi["usePreloadRoute"];
export const useResolvedPath =
	solidUseResolvedPath as unknown as WeatherRouterApi["useResolvedPath"];
export const useSearchParams =
	solidUseSearchParams as unknown as WeatherRouterApi["useSearchParams"];
