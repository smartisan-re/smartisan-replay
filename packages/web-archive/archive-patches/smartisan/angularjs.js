import { rewriteMediaQueries } from "../media-queries.js";

export function onAngularReady(configure) {
	document.addEventListener("DOMContentLoaded", () => {
		for (const sheet of document.styleSheets) {
			if (sheet.href) rewriteMediaQueries(sheet.cssRules);
		}

		// These apps load apps.services before running their own route hooks.
		const services = window.angular.module("apps.services");
		const mobile = matchMedia("(max-width: 736px)");
		const isMobile = () => mobile.matches;
		services.run([
			"Utils",
			(utils) => {
				utils.isMobile = isMobile;
			},
		]);

		configure(services, mobile);
	});
}

export function installAngularJS(product) {
	onAngularReady((services, mobile) => {
		if (product === "jianguo") {
			services.run([
				"$route",
				"$rootScope",
				"Overview",
				"SubNav",
				(route, rootScope, overview, subNav) => {
					// PageCtrl only activates the phone artwork when entering at 480–736px.
					// Let the original CSS hide it at ≤480px and reveal it on resize.
					rootScope.$on("$viewContentLoaded", () => {
						if (mobile.matches) overview.initial();
					});
					mobile.addEventListener("change", () => {
						// PageCtrl in /jianguo/js/module_c23bfe1076.js only resets
						// desktop paging on desktop, leaving scrolling locked on mobile.
						if (mobile.matches) {
							overview.reset();
							subNav.reset();
						} else {
							document.querySelector(".main").style.removeProperty("overflow");
						}
						route.reload();
					});
				},
			]);
			return;
		}

		if (product === "t2") {
			// /t2/js/app_a822e6609f.js selects templates via a global, controllers use Utils.
			window.isMobile = isMobile;
			services.run([
				"$route",
				(route) => {
					mobile.addEventListener("change", () => {
						// OverviewCtrl cancels its recurring text animation only on navigation.
						route.current?.scope?.$broadcast("$locationChangeStart");
						route.reload();
					});
				},
			]);
			return;
		}

		// /t1/js/app_63587256dd.js registers separate mobile routes.
		services.run([
			"$rootScope",
			"$location",
			(rootScope, location) => {
				mobile.addEventListener("change", () => {
					rootScope.$apply(() => {
						rootScope.isMobile = mobile.matches;
						// A reload would mount the old controller before T1 redirects it.
						const path = location.path().replace(/-mobile$/, "");
						location.path(mobile.matches ? path + "-mobile" : path).replace();
					});
				});
			},
		]);
	});
}
