import { type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useDrawerProviderContext } from "./DrawerProviderContext.tsx";

export interface DrawerIndentBackgroundProps extends useRender.ComponentProps<"div"> {}

/** A background layer whose state follows descendant drawers in the nearest provider. */
export function DrawerIndentBackground(props: DrawerIndentBackgroundProps): JSX.Element {
	const provider = useDrawerProviderContext();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"data-active",
		"data-inactive",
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
		props: mergeProps(others, {
			get ["data-active"]() {
				return provider?.active() ? "" : undefined;
			},
			get ["data-inactive"]() {
				return provider?.active() ? undefined : "";
			},
		}),
	});

	return <>{element()}</>;
}

export namespace DrawerIndentBackground {
	export type Props = DrawerIndentBackgroundProps;
}
