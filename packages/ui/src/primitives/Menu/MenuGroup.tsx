import { createSignal, type JSX, mergeProps, splitProps } from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { MenuGroupContext } from "./MenuGroupContext.tsx";

export interface MenuGroupProps extends useRender.ComponentProps<"div"> {}

/** Groups related menu items and can be labelled by a nested GroupLabel. */
export function MenuGroup(props: MenuGroupProps): JSX.Element {
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"role",
		"aria-labelledby",
	]);
	const [labelId, setLabelId] = createSignal<string>();
	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: local.ref,
		get children() {
			return (
				<MenuGroupContext.Provider value={{ labelId, setLabelId }}>
					{local.children as JSX.Element}
				</MenuGroupContext.Provider>
			);
		},
		props: mergeProps(others, {
			get role() {
				return local.role ?? "group";
			},
			get ["aria-labelledby"]() {
				return local["aria-labelledby"] ?? labelId();
			},
		}),
	});

	return <>{element()}</>;
}

export namespace MenuGroup {
	export type Props = MenuGroupProps;
}
