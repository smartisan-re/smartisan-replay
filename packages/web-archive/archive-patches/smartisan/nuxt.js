// /delta/81f2fd6.js calls this hook once the archived Nuxt app has hydrated.
export function installNuxt(product) {
	if (product === "jianguopro3") installPro3Scroll();

	window._onNuxtLoaded = async (nuxt) => {
		if (product === "jianguopro3") {
			const layout = await nuxt.loadLayout("mobile");
			adaptMobileDirection(layout);
		} else if (product === "tnt-go") {
			useOriginalOsImages(nuxt.$route);
			nuxt.$router.afterEach(useOriginalOsImages);
		}

		const mobile = matchMedia("(max-width: 736px)");
		const { context, $store } = nuxt;

		// Route middleware replaces context.device from the UA before committing it to Vuex.
		let device;
		Object.defineProperty(context, "device", {
			get: () => device,
			set(value) {
				device = { ...value, isMobile: mobile.matches };
			},
		});

		function updateLayout() {
			// The page reads Vuex, but its layout chooses the header and subnav from context.
			context.device = $store.state.device;
			$store.commit("setDevice", context.device);
			const { layout } = nuxt.$route.matched[0].components.default.options;
			nuxt.setLayout(layout(context));
		}

		// The original mobile script keeps writing the initial width / 10 on resize.
		const style = document.createElement("style");
		style.textContent = `
			html { font-size: initial !important; }
			body { font-size: inherit !important; }
			@media ${mobile.media} {
				html { font-size: 10vw !important; }
				body { font-size: 14px !important; }
			}
		`;
		document.head.append(style);
		mobile.addEventListener("change", updateLayout);
		updateLayout();
	};
}

// /delta/81f2fd6.js starts Nuxt once chunks 2 and 15 are ready. Queue our
// entry first: _onNuxtLoaded is too late to fix the initial desktop mount.
function installPro3Scroll() {
	const chunks = (window.webpackJsonp ??= []);
	chunks.push([
		[],
		{
			pro3Scroll(module, exports, require) {
				// HorizontalAndVerticalScroll is in cf56389.js or 255b0df.js (specs).
				const factory = require.m[407];
				require.m[407] = function (module, exports, require) {
					factory.call(this, module, exports, require);
					exports.a.mounted = mountPro3Scroll;
				};
			},
		},
		[["pro3Scroll", 2, 15]],
	]);
}

// The original anonymous listeners outlive the component and read a detached
// scrollContent ref after a route or layout change.
function mountPro3Scroll() {
	this.isSupportTouch = "ontouchmove" in document;
	this.isSupportMouse = "onmousewheel" in document;
	this.isHasScrollingEle = "scrollingElement" in document;
	this._initScrollSize();

	const resize = () => this._initScrollSize();
	const scroll = () => {
		this.$route.meta.scroll = false;
		const element = this.isHasScrollingEle ? document.scrollingElement : document.documentElement;
		this.scroll.contentTranslate = element.scrollTop;
		this.$emit("translate", this.scroll.contentTranslate);
	};
	window.addEventListener("resize", resize);
	if (!this.isSupportTouch || this.isSupportMouse) document.addEventListener("scroll", scroll);
	this.$once("hook:beforeDestroy", () => {
		window.removeEventListener("resize", resize);
		document.removeEventListener("scroll", scroll);
	});
}

// /delta/198fc42.js reuses these three lists across mounts. Only the original
// JPGs were captured for TNT OS 2.0's mobile page, not the OSS WebP variants.
function useOriginalOsImages(route) {
	if (route.name !== "tnt-go-os") return;

	const { OsMobile } = route.matched[0].components.default.options.components;
	const { OS_LIST_MOBILE_1, OS_LIST_MOBILE_2, OS_LIST_MOBILE_3 } = OsMobile.data();
	for (const list of [OS_LIST_MOBILE_1, OS_LIST_MOBILE_2, OS_LIST_MOBILE_3]) {
		for (const image of list) {
			image.img3x = image.img3x.replace("?x-oss-process=image/format,webp", "");
		}
	}
}

// Pro 3 selects separate image sets for portrait and landscape. Use the replay
// viewport, not the physical device orientation read by the original layout.
function adaptMobileDirection(layout) {
	const landscape = matchMedia("(orientation: landscape)");
	layout.options.methods.screenDirection = function () {
		this.direction = landscape.matches ? "crosswise" : "vertical";
		this.$store.commit("setDirection", this.direction);
	};

	// A phone's orientationchange fires before the replay viewport resizes.
	layout.mixin({
		mounted() {
			landscape.addEventListener("change", this.screenDirection);
		},
		beforeDestroy() {
			landscape.removeEventListener("change", this.screenDirection);
		},
	});
}
