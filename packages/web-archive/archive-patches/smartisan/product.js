import { installNavigation } from "../angular/navigation.js";
import { installResponsive } from "../angular/responsive.js";
import { createRuntime } from "../angular/runtime.js";

export function installProduct({
	entry,
	core = 2,
	platform,
	platformFactory = "a",
	rootModule,
	device,
	header,
	footer,
	jquery = 24,
	mobileCopies = [],
	desktopOnly = false,
	desktopFooter = false,
}) {
	const runtime = createRuntime({ entry, core, platform, platformFactory, rootModule });
	function configureDevice(DeviceMobileService, mobile) {
		// Smartisan writes the device flags in initDevice rather than returning a boolean.
		const initDevice = DeviceMobileService.prototype.initDevice;
		DeviceMobileService.prototype.initDevice = function () {
			initDevice.call(this);
			this.isMobile = mobile.matches;
		};
	}
	// Service has no mobile home: the original component redirects to the store.
	if (desktopOnly) {
		runtime.onModule(device, ({ a }) => configureDevice(a, { matches: false }));
		return;
	}
	const responsive = installResponsive(runtime, device, configureDevice);
	installNavigation(runtime, responsive, { header, jquery });

	// The event page recreates its desktop-only footer after window.load has
	// already fired. The original footer only reveals itself on that event.
	if (desktopFooter) {
		runtime.onModule(footer, ({ a: Footer }) => {
			const init = Footer.prototype.ngOnInit;
			Footer.prototype.ngOnInit = function () {
				init.call(this);
				if (document.readyState === "complete") this.onLoad();
			};
		});
	}

	// Persistent components copy isMobile only once in their constructor.
	const copies = desktopFooter ? mobileCopies : [[footer, "deviceMobileService"], ...mobileCopies];
	for (const [id, field] of copies) {
		runtime.onModule(id, ({ a: Component }) => {
			const init = Component.prototype.ngOnInit;
			Component.prototype.ngOnInit = function () {
				Object.defineProperty(this, "isMobile", { get: () => this[field].isMobile });
				init.call(this);
			};
		});
	}
}
