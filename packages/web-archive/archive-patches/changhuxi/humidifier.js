import { installNavigation } from "./navigation.js";
import { installResponsive } from "./responsive.js";
import { createRuntime } from "./runtime.js";

// Module IDs belong to the captured /humidifier/ bundles:
// app.20caac812959965794c9.bundle.js, commons.1692b06c658ebed90885.bundle.js,
// 0.0c77b513ddaf5a9b634b.chunk.js (overview), 1.16f2b8501480f3649df5.chunk.js (specs).
export function installHumidifier() {
	const runtime = createRuntime({ entry: 709, core: 2, platform: 63, rootModule: 710 });
	const responsive = installResponsive(runtime, 47);
	installNavigation(runtime, responsive, { header: 162, jquery: 21 });

	let selectedModel;
	for (const id of [864, 865, 866, 867]) {
		runtime.onModule(id, ({ a: Component }) => {
			const init = Component.prototype.ngOnInit;
			Component.prototype.ngOnInit = function () {
				init.call(this);
				// Original ngOnInit reads the URL again when *ngIf creates the other layout.
				// Preserve the model selected in this document instead of reverting to it.
				selectedModel ??= this.isSuper;
				this.isSuper = selectedModel;
				document.cookie = `isSuper=${selectedModel};path=/`;
			};
			if (id === 864 || id === 865) {
				const select = Component.prototype.superBtn;
				Component.prototype.superBtn = function (isSuper) {
					selectedModel = isSuper;
					return select.call(this, isSuper);
				};
			}
		});
	}
}
