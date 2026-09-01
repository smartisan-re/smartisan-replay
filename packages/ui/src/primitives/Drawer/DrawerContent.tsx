import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useDrawerRootContext } from "./DrawerRootContext.tsx";

export interface DrawerContentProps extends useRender.ComponentProps<"div"> {}

/** A container whose non-touch interactions do not initiate drawer swipes. */
export function DrawerContent(props: DrawerContentProps): JSX.Element {
	useDrawerRootContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"data-drawer-content",
	]);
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
		props: mergeProps(others, { "data-drawer-content": "" }),
	});

	return <>{element()}</>;
}

export namespace DrawerContent {
	export type Props = DrawerContentProps;
}
