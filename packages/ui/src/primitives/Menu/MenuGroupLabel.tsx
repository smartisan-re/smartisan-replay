import {
	createEffect,
	createUniqueId,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useMenuGroupContext } from "./MenuGroupContext.tsx";

export interface MenuGroupLabelProps extends useRender.ComponentProps<"div"> {}

/** An accessible label for the nearest Group or RadioGroup. */
export function MenuGroupLabel(props: MenuGroupLabelProps): JSX.Element {
	const context = useMenuGroupContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "id"]);
	const generatedId = `menu-group-label-${createUniqueId()}`;
	const id = () => local.id ?? generatedId;

	createEffect(() => context.setLabelId(id()));
	onCleanup(() => {
		if (context.labelId() === id()) context.setLabelId(undefined);
	});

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
			get id() {
				return id();
			},
		}),
	});

	return <>{element()}</>;
}

export namespace MenuGroupLabel {
	export type Props = MenuGroupLabelProps;
}
