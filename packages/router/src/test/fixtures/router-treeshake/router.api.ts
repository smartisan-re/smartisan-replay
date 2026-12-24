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

interface TestRouteRegistry {}

type TestRouterApi = RouterApi<TestRouteRegistry>;

export const Link = SolidLink as unknown as TestRouterApi["Link"];
export const Navigate = SolidNavigate as unknown as TestRouterApi["Navigate"];
export const redirect = solidRedirect as unknown as TestRouterApi["redirect"];
export const useCurrentMatches =
	solidUseCurrentMatches as unknown as TestRouterApi["useCurrentMatches"];
export const useHash = solidUseHash as unknown as TestRouterApi["useHash"];
export const useHref = solidUseHref as unknown as TestRouterApi["useHref"];
export const useLocation = solidUseLocation as unknown as TestRouterApi["useLocation"];
export const useMatch = solidUseMatch as unknown as TestRouterApi["useMatch"];
export const useNavigate = solidUseNavigate as unknown as TestRouterApi["useNavigate"];
export const useParams = solidUseParams as unknown as TestRouterApi["useParams"];
export const usePreloadRoute = solidUsePreloadRoute as unknown as TestRouterApi["usePreloadRoute"];
export const useResolvedPath = solidUseResolvedPath as unknown as TestRouterApi["useResolvedPath"];
export const useSearchParams = solidUseSearchParams as unknown as TestRouterApi["useSearchParams"];
