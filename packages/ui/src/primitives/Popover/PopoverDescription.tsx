import {
	createEffect,
	createUniqueId,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { usePopoverRootContext } from "./PopoverRootContext.tsx";

export interface PopoverDescriptionProps extends useRender.ComponentProps<"p"> {}

/**
 * A paragraph that describes the popup.
 */
export function PopoverDescription(props: PopoverDescriptionProps): JSX.Element {
	const context = usePopoverRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "id"]);
	const generatedId = `popover-description-${createUniqueId()}`;
	const id = () => local.id ?? generatedId;

	createEffect(() => {
		const currentId = id();
		context.setDescriptionId(currentId);
		onCleanup(() => {
			if (context.descriptionId() === currentId) context.setDescriptionId(undefined);
		});
	});

	const element = useRender({
		get render() {
			return local.render ?? "p";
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

export namespace PopoverDescription {
	export type Props = PopoverDescriptionProps;
}
