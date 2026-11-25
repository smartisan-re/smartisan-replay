export function installNavigation(runtime, responsive, { header, jquery }) {
	runtime.onModule(header, ({ a: Header }, require) => {
		const $ = require(jquery);
		const afterViewInit = Header.prototype.ngAfterViewInit;
		Header.prototype.ngAfterViewInit = function () {
			afterViewInit.call(this);
			let initialized = this.deviceMobileService.isMobile;
			responsive.onChange((isMobile) => {
				if (initialized) {
					this.navScroll.destroy();
					$("body").off("mobileNavTap", "#nav-drawer");
				}
				this.mobileHeaderActive = false;
				// *ngIf recreates the drawer on every mobile entry, not only the first.
				if (isMobile) this.mobileInit();
				initialized = isMobile;
			});
		};
	});
}
