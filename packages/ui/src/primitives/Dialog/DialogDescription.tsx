import {
	createEffect,
	createUniqueId,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useDialogRootContext } from "./DialogRootContext.tsx";

export interface DialogDescriptionProps extends useRender.ComponentProps<"p"> {}

/** A paragraph that describes the dialog. */
export function DialogDescription(props: DialogDescriptionProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "id"]);
	const generatedId = `dialog-description-${createUniqueId()}`;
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

export namespace DialogDescription {
	export type Props = DialogDescriptionProps;
}
