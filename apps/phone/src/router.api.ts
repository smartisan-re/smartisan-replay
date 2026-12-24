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
import type {} from "./routes/call-log/all.tsx";
import type {} from "./routes/call-log/layout.tsx";
import type {} from "./routes/call-log/missed.tsx";
import type {} from "./routes/contacts/all.tsx";
import type {} from "./routes/contacts/groups.tsx";
import type {} from "./routes/contacts/layout.tsx";
import type {} from "./routes/dialpad/page.tsx";
import type {} from "./routes/favorites/page.tsx";

export interface PhoneRouteRegistry {}

type PhoneRouterApi = RouterApi<PhoneRouteRegistry>;

export const Link = SolidLink as unknown as PhoneRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as PhoneRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as PhoneRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as PhoneRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as PhoneRouterApi["useHash"];
export const useHref = solidUseHref as unknown as PhoneRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as PhoneRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as PhoneRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as PhoneRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as PhoneRouterApi["useParams"];
export const usePreloadRoute = solidUsePreloadRoute as unknown as PhoneRouterApi["usePreloadRoute"];
export const useResolvedPath = solidUseResolvedPath as unknown as PhoneRouterApi["useResolvedPath"];
export const useSearchParams = solidUseSearchParams as unknown as PhoneRouterApi["useSearchParams"];
