import { installMuseum } from "./museum.js";

export function installSpecial(services) {
	const app = window.angular.module("specialApp");
	installRecruiting(app);
	installMuseum(app);

	services.run([
		"$route",
		"$rootScope",
		"Utils",
		(route, rootScope, utils) => {
			// friends-mobile.html is empty. Use the desktop map at every width.
			const friends = route.routes["/friends"];
			friends.templateUrl = "view/html/friends.html";
			// Only FriendsCtrl needs the missing server clock to mark events as ended.
			friends.resolve = {
				Utils: () => ({
					...utils,
					getServerTime: async () => ({ now: Date.now() / 1000 }),
				}),
			};

			// FriendsCtrl sizes the chart only once, when the template is mounted.
			rootScope.$on("$viewContentLoaded", ({ targetScope }) => {
				if (route.current.controller !== "FriendsCtrl") return;
				const container = document.getElementById("container");
				const chart = window.echarts.getInstanceByDom(container);
				const observer = new ResizeObserver(() => chart.resize());
				observer.observe(container);
				targetScope.$on("$destroy", () => observer.disconnect());
			});
		},
	]);

	const style = document.createElement("style");
	style.textContent = `
		/* EnterpriseCtrl writes the initial mobile height inline. Keep its ratio on resize. */
		.enterprise .content-top .m-bg { height: auto !important; }
		@media (max-width: 736px) {
			.enterprise .content-top .m-bg { height: 135.632vw !important; }
		}

		.page-friends .friends-container { height: 100vh !important; }
		.page-friends .friends-wrapper .title-navbar { max-width: 100%; }
		@media (max-width: 736px) {
			.page-friends .friends-wrapper .title-navbar { line-height: 45px; }
		}
		@media (max-width: 460px) {
			.page-friends .friends-wrapper .map-mask ul.map-popup { left: 0; margin-left: 0; width: 100%; }
			.page-friends .friends-wrapper .map-mask ul.map-popup li { width: 100%; }
		}
	`;
	document.head.append(style);
}

function installRecruiting(app) {
	// /special/js/app_68d77945da.js still lists these routes in comments.
	const pages = [
		["handshaker-recruiting", "handshaker-recruiting", "HandshakerRecruitingCtrl"],
		["wallet-recruiting", "recruiting", "RecruitingCtrl"],
		["r1-recruiting", "r1-recruiting", "r1RecruitingCtrl"],
		["os-recruiting", "pro2s-recruiting", "Pro2SRecruitingCtrl"],
	];

	app.config([
		"$routeProvider",
		(routes) => {
			for (const [path, template, controller] of pages) {
				routes.when("/" + path, {
					templateUrl: "view/html/" + template + ".html",
					controller,
					pageClass: "recruitingClass",
				});
			}
		},
	]);

	app.run([
		"$templateCache",
		(templates) => {
			// Keep the original local validation without fetching a live CAPTCHA
			// or passing the entered account, email and IMEI to CartRequest.
			for (const [, template] of pages) {
				const url = "view/html/" + template + ".html";
				const html = templates
					.get(url)
					.replace(/<img [^>]*{{loginCaptchaUrl}}[^>]*>/, "")
					.replace("sumbit(form)", "util.submitted = true");
				templates.put(url, html);
			}
		},
	]);
}
