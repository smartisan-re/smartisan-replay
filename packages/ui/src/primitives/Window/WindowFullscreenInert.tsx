import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useWindowManagerContext } from "./WindowManagerContext.tsx";

export interface WindowFullscreenInertProps extends useRender.ComponentProps<"div"> {}

/** Makes non-window desktop content inaccessible while a managed window is fullscreen. */
export function WindowFullscreenInert(props: WindowFullscreenInertProps): JSX.Element {
	const manager = useWindowManagerContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render"]);
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get inert() {
				return manager.hasFullscreenWindow() || undefined;
			},
			get ["data-window-fullscreen-inert"]() {
				return manager.hasFullscreenWindow() ? "" : undefined;
			},
		}),
	});
	return <>{element()}</>;
}

export namespace WindowFullscreenInert {
	export type Props = WindowFullscreenInertProps;
}
