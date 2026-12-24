import { renderMuseumPoster } from "./museum-poster.js";

export function installMuseum(app) {
	const mobile = matchMedia("(max-width: 736px)");
	const path = "/jianguofeeling";
	const template = mobile.matches ? "jianguofeeling-mobile" : "jianguofeeling";
	const templateUrl = "view/html/" + template + ".html";

	// Restore the route from /special/js/app_7ec8cb124e.js. The public gallery
	// endpoint no longer serves the list that both controllers require.
	app.config([
		"$routeProvider",
		(routes) => {
			routes.when(path, {
				templateUrl,
				controller: mobile.matches ? "JianguofeelingMobileCtrl" : "JianguofeelingCtrl",
				pageClass: mobile.matches ? "jgmobile" : "jianguofeeling",
				resolve: {
					shellList: () => ({ data: { list: [] } }),
					User: () => ({ getUser: () => ({}) }),
				},
			});
		},
	]);

	app.run([
		"$templateCache",
		"$rootScope",
		"$route",
		(templates, rootScope, route) => {
			// The original jQuery handlers already open the editor. Only the
			// additional Angular click handler redirects anonymous users to login.
			const html = templates
				.get(templateUrl)
				.replace('ng-click="shareLogin()"', "")
				.replace("青色心情", "绿色心情")
				.replaceAll('src="{{posterData.mood_pic}}"', "")
				.replace('href="{{posterData.mood_pic}}"', "")
				// Locally generated posters have no order or share ID.
				.replace(/<(button|a) class="bt-share-poster[^>]*>[^<]*<\/\1>/, "")
				.replace('ng-click="changeMoodText()"', 'style="display:none"')
				.replace('class="other-feeling"', 'class="other-feeling" style="visibility:hidden"');
			templates.put(templateUrl, html);

			// Keep both controllers' validation, error messages and result transitions.
			window.$.ajaxTransport("+*", (_, original) => {
				if (
					route.current?.originalPath !== path ||
					original.url !== "//www.smartisan.com/beike/index.php?r=mood/create"
				)
					return;
				const { scope } = route.current;
				return {
					async send(headers, complete) {
						const blob = await renderMuseumPoster(scope.colorMsg, original.data.mood_text);
						if (!blob) {
							complete(200, "OK", { json: { code: 1, errInfo: { 31007: true } } });
							return;
						}
						complete(200, "OK", { json: { code: 0, data: { blob } } });
					},
				};
			});

			window.$.ajaxPrefilter((options, original, request) => {
				if (route.current?.originalPath !== path) return;
				if (
					original.url === "//www.smartisan.com/beike/index.php?r=mood/top" ||
					original.url.startsWith("http://open.smartisan.com/smartisan/jconfig?")
				) {
					request.abort();
				}
			});

			rootScope.$on("$viewContentLoaded", ({ targetScope }) => {
				if (route.current.originalPath !== path) return;
				bindPoster(targetScope);
				bindLayout(mobile, targetScope);
			});
		},
	]);
}

function bindPoster(scope) {
	// The archived AngularJS marks blob: URLs as unsafe in both src and href.
	// Bind only the locally generated PNG, without changing its URL policy.
	const $ = window.$;
	let url;
	scope.$watch("posterData.blob", (blob) => {
		if (!blob) return;
		if (url) URL.revokeObjectURL(url);
		url = URL.createObjectURL(blob);
		$(".build-poster, .download-poster").attr("src", url);
		$(".write-poster .download").attr("href", url);
		// The mobile success callback hides page-write instead of page-write2.
		$(".page-write2").removeClass("on");
	});
	// The original controllers keep the last result even after leaving the poster.
	$(".page-poster .bt-home, .bt-poster-close, .write-shadow").on("click", () => {
		scope.posterData = {};
	});
	scope.$on("$destroy", () => {
		if (url) URL.revokeObjectURL(url);
	});
}

function bindLayout(mobile, scope) {
	const player = window.__WB_top_frame;
	const $ = window.$;
	const isMobile = mobile.matches;

	// Both controllers leave timers and window handlers behind on route reload.
	// Carry the draft only across the document switch, in this replay frame.
	function switchLayout() {
		if (!player.museumDraft) {
			// During the result transition neither the editor nor the poster is visible.
			const poster = scope.posterData?.blob;
			const editing = isMobile ? $(".page-write2").hasClass("on") : $(".write-text").is(":visible");
			const choosing = isMobile
				? $(".page-write").hasClass("on")
				: $(".write-shell").is(":visible");
			if (poster || editing || choosing) {
				player.museumDraft = {
					editing,
					color: scope.colorMsg.cClass,
					text: scope.feelingContent,
					poster,
				};
			}
		}
		window.location.reload();
	}
	mobile.addEventListener("change", switchLayout);
	scope.$on("$destroy", () => mobile.removeEventListener("change", switchLayout));

	const draft = player.museumDraft;
	if (!draft) return;
	scope.feelingContent = draft.text;
	scope.setWriteColor(draft.color);
	if (draft.poster) scope.posterData = { blob: draft.poster };
	if (isMobile) {
		// The mobile intro clears every section before revealing the title.
		const title = document.querySelector(".page-title");
		const intro = new MutationObserver(() => {
			intro.disconnect();
			title.classList.remove("on");
			$(draft.poster ? ".page-poster" : draft.editing ? ".page-write2" : ".page-write").addClass(
				"on",
			);
			delete player.museumDraft;
		});
		intro.observe(title, { attributes: true, attributeFilter: ["class"] });
	} else {
		$(".page-one-bg").hide();
		$(".page-shell").addClass("active");
		$(".pg-write").css("display", "block");
		if (draft.poster) {
			$(".write-poster").css("display", "block");
		} else {
			$(".write-middle").css("display", "block");
			$(draft.editing ? ".write-text" : ".write-shell").css("display", "block");
		}
		delete player.museumDraft;
	}
}
