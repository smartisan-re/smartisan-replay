import { Window } from "@sos/ui";
import { type JSX, Show, splitProps } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowsContainerProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DesktopWindowsContainer(props: DesktopWindowsContainerProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const [local, others] = splitProps(props, ["children"]);

	return (
		<div ref={desktopRootContext.setContainerElement} {...others}>
			<Show when={desktopRootContext.containerElement()}>
				{(containerAccessor) => (
					<Window.Config portal={containerAccessor()}>{local.children}</Window.Config>
				)}
			</Show>
		</div>
	);
}

export namespace DesktopWindowsContainer {
	export type Props = DesktopWindowsContainerProps;
}
