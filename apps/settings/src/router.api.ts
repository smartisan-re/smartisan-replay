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
import type {} from "./routes/about/index.tsx";

export interface SettingsRouteRegistry {}

type SettingsRouterApi = RouterApi<SettingsRouteRegistry>;

export const Link = SolidLink as unknown as SettingsRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as SettingsRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as SettingsRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as SettingsRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as SettingsRouterApi["useHash"];
export const useHref = solidUseHref as unknown as SettingsRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as SettingsRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as SettingsRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as SettingsRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as SettingsRouterApi["useParams"];
export const usePreloadRoute =
	solidUsePreloadRoute as unknown as SettingsRouterApi["usePreloadRoute"];
export const useResolvedPath =
	solidUseResolvedPath as unknown as SettingsRouterApi["useResolvedPath"];
export const useSearchParams =
	solidUseSearchParams as unknown as SettingsRouterApi["useSearchParams"];
