import clsx from "clsx";
import { type JSX, Show, splitProps } from "solid-js";
import classes from "./index.module.scss";
import { useWindowRootContext } from "./WindowRootContext.tsx";

export interface WindowPositionerProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function WindowPositioner(props: WindowPositionerProps) {
	const windowRootContext = useWindowRootContext();

	const [local, others] = splitProps(props, ["class", "style"]);

	return (
		<Show when={windowRootContext.open()}>
			<div
				class={clsx(classes.positioner, local.class)}
				style={{
					"inline-size": `${windowRootContext.size().inline}px`,
					"block-size": `${windowRootContext.size().block}px`,
					transform: `translate3d(${windowRootContext.position().x}px, ${windowRootContext.position().y}px, 0)`,
					...(typeof local.style === "object" && local.style !== null
						? (local.style as JSX.CSSProperties)
						: {}),
				}}
				{...others}
			/>
		</Show>
	);
}

export namespace WindowPositioner {
	export type Props = WindowPositionerProps;
}
