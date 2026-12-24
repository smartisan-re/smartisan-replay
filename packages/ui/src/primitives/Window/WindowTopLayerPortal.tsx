import { type JSX } from "solid-js";
import {
	OverlayPortalCore,
	type OverlayPortalCoreProps,
} from "../internal/overlay/OverlayPortalCore.tsx";
import { useOverlayScopeContext } from "../internal/overlay/OverlayScopeContext.tsx";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowTopLayerPortalProps extends Omit<
	OverlayPortalCoreProps,
	"enabled" | "scope" | "onElementChange" | "container"
> {}

/** Mounts into the window's top layer while preserving logical overlay ancestry. */
export function WindowTopLayerPortal(props: WindowTopLayerPortalProps): JSX.Element {
	const root = useWindowRootContext();
	const scope = useOverlayScopeContext();
	return (
		<OverlayPortalCore
			{...props}
			enabled={() => !!root.topLayerElement() && root.open()}
			container={root.topLayerElement()}
			scope={scope}
		/>
	);
}

export namespace WindowTopLayerPortal {
	export type Props = WindowTopLayerPortalProps;
}
