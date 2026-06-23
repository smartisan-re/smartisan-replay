import { Window as UIWindow } from "@sos/ui";
import { Window853 as UIWindow853 } from "@sos/ui";
import { type JSX, Show } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";

export interface DesktopWindowProps {
	id: string;
}

export function DesktopWindow(props: DesktopWindowProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const windowState = () => desktopRootContext.windowInstances[props.id];
	const windowOptions = () => windowState()?.metadata.windowOptions;

	return (
		<Show when={windowState()}>
			{(state) => (
				<UIWindow.Root
					open={state().open}
					onOpenChange={(next) => {
						if (next) {
							desktopRootContext.openWindow(props.id);
						} else {
							desktopRootContext.closeWindow(props.id);
						}
					}}
					size={state().size}
					onSizeChange={(next) => desktopRootContext.updateWindowSize(props.id, next)}
					position={state().position}
					onPositionChange={(next) => desktopRootContext.updateWindowPosition(props.id, next)}
					aspectRatio={windowOptions()?.aspectRatio}
				>
					<UIWindow.Portal>
						<UIWindow.Positioner style={{ "z-index": desktopRootContext.getZIndex(props.id) }}>
							<UIWindow853.Popup
								ref={(el) => desktopRootContext.setPopupElement(props.id, el)}
								variant={windowOptions()?.theme === "dark" ? "dark" : undefined}
								onFocusIn={() => desktopRootContext.raiseWindow(props.id)}
							>
								<UIWindow853.Bar titleProps={{ children: state().metadata.name }} />
								<UIWindow853.Content>
									{(() => {
										const Component = state().Component;
										return <Component />;
									})()}
								</UIWindow853.Content>
								<UIWindow.Resizer />
							</UIWindow853.Popup>
						</UIWindow.Positioner>
					</UIWindow.Portal>
				</UIWindow.Root>
			)}
		</Show>
	);
}

export namespace DesktopWindow {
	export type Props = DesktopWindowProps;
}
