import { type JSX, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";

export interface DialogContentProps extends useRender.ComponentProps<"div"> {}

/** A plain content container with no drawer-specific interaction handling. */
export function DialogContent(props: DialogContentProps): JSX.Element {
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
		props: others,
	});

	return <>{element()}</>;
}

export namespace DialogContent {
	export type Props = DialogContentProps;
}
