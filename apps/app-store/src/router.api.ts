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
import type {} from "./routes/community/$appId.tsx";
import type {} from "./routes/community/index.tsx";
import type {} from "./routes/community/route.tsx";
import type {} from "./routes/icons/route.tsx";
import type {} from "./routes/icons/system-common/index.tsx";
import type {} from "./routes/icons/system/$iconId.tsx";
import type {} from "./routes/icons/system/route.tsx";
import type {} from "./routes/icons/third-party/$iconId.tsx";
import type {} from "./routes/icons/third-party/route.tsx";
import type {} from "./routes/search/index.tsx";

export interface AppStoreRouteRegistry {}

type AppStoreRouterApi = RouterApi<AppStoreRouteRegistry>;

export const Link = SolidLink as unknown as AppStoreRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as AppStoreRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as AppStoreRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as AppStoreRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as AppStoreRouterApi["useHash"];
export const useHref = solidUseHref as unknown as AppStoreRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as AppStoreRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as AppStoreRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as AppStoreRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as AppStoreRouterApi["useParams"];
export const usePreloadRoute =
	solidUsePreloadRoute as unknown as AppStoreRouterApi["usePreloadRoute"];
export const useResolvedPath =
	solidUseResolvedPath as unknown as AppStoreRouterApi["useResolvedPath"];
export const useSearchParams =
	solidUseSearchParams as unknown as AppStoreRouterApi["useSearchParams"];
