// These archived sites use Webpack 3 JSONP and Angular's production AOT runtime.
// Intercept factories before execution; no Angular debug APIs are available.
export function createRuntime({ entry, core, platform, platformFactory, rootModule }) {
	const moduleHooks = new Map();
	const bootstrapHooks = [];
	let jsonp;

	Object.defineProperty(window, "webpackJsonp", {
		configurable: true,
		get: () => jsonp,
		set(callback) {
			jsonp = function (chunks, modules, ...rest) {
				for (const [id, hook] of moduleHooks) {
					const factory = modules[id];
					if (!factory) continue;
					moduleHooks.delete(id);
					modules[id] = function (module, exports, require) {
						factory.call(this, module, exports, require);
						hook(module.exports, require);
					};
				}

				const start = modules[entry];
				if (start) {
					modules[entry] = function (module, exports, require) {
						// Preserve the entry's import order: the root module enables production
						// mode before the platform is created. PlatformRef itself is only an
						// abstract base here; intercept the concrete instance, not its base.
						const platformExports = require(platform);
						require(rootModule);
						const instance = platformExports[platformFactory]();
						const { NgZone, ApplicationRef } = require(core);
						const bootstrap = instance.bootstrapModuleFactory;
						instance.bootstrapModuleFactory = function (...args) {
							const result = bootstrap.apply(this, args);
							result.then((moduleRef) => {
								for (const hook of bootstrapHooks) {
									hook({
										injector: moduleRef.injector,
										zone: moduleRef.injector.get(NgZone),
										application: moduleRef.injector.get(ApplicationRef),
										require,
									});
								}
							});
							return result;
						};
						try {
							return start.call(this, module, exports, require);
						} finally {
							instance.bootstrapModuleFactory = bootstrap;
						}
					};
				}
				// Capture this assignment's callback: the next JSONP runtime may call its predecessor.
				return callback.call(this, chunks, modules, ...rest);
			};
		},
	});

	return {
		onModule: (id, hook) => moduleHooks.set(id, hook),
		onBootstrap: (hook) => bootstrapHooks.push(hook),
	};
}
