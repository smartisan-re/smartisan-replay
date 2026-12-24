import { untrack } from "solid-js";

/**
 * Keeps a composed part's props object stable while forwarding reads to the
 * latest object supplied by the caller.
 *
 * Solid may replace a subtree when a spread source itself changes identity.
 * Window parts such as Positioner and Popup wrap stateful application content,
 * so their prop containers must stay stable even when an individual field is
 * reactive.
 */
export function createForwardedProps<Props extends object>(getProps: () => Props): Props {
	return new Proxy({} as Props, {
		get(_target, property) {
			return Reflect.get(getProps(), property);
		},
		has(_target, property) {
			return untrack(() => Reflect.has(getProps(), property));
		},
		ownKeys() {
			return untrack(() => Reflect.ownKeys(getProps()));
		},
		getOwnPropertyDescriptor(_target, property) {
			return untrack(() => {
				if (!Reflect.has(getProps(), property)) return undefined;
				return {
					enumerable: true,
					configurable: true,
					get: () => Reflect.get(getProps(), property),
				};
			});
		},
	});
}
