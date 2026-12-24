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

export interface DialogTitleProps extends useRender.ComponentProps<"h2"> {}

/** A heading that labels the dialog. */
export function DialogTitle(props: DialogTitleProps): JSX.Element {
	const context = useDialogRootContext();
	const [local, others] = splitProps(props, ["children", "class", "ref", "render", "id"]);
	const generatedId = `dialog-title-${createUniqueId()}`;
	const id = () => local.id ?? generatedId;

	createEffect(() => {
		const currentId = id();
		context.setTitleId(currentId);
		onCleanup(() => {
			if (context.titleId() === currentId) context.setTitleId(undefined);
		});
	});

	const element = useRender({
		get render() {
			return local.render ?? "h2";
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

export namespace DialogTitle {
	export type Props = DialogTitleProps;
}
