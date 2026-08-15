import { Window } from "@sos/ui/primitive";
import { type JSX, Show, splitProps } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowsContainerProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DesktopWindowsContainer(props: DesktopWindowsContainerProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const [local, others] = splitProps(props, ["children"]);

	return (
		<Window.WorkArea ref={desktopRootContext.setContainerElement} {...others}>
			<Show when={desktopRootContext.containerElement()}>
				{(workArea) => (
					<Window.MountScope container={workArea()}>{local.children}</Window.MountScope>
				)}
			</Show>
		</Window.WorkArea>
	);
}

export namespace DesktopWindowsContainer {
	export type Props = DesktopWindowsContainerProps;
}
