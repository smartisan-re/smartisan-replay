import { RouterHost } from "@sos/router";
import { ScreenCaptureRoot } from "@sos/screen-capture";
import { Window853 as UIWindow853 } from "@sos/ui";
import { ErrorBoundary, type JSX } from "solid-js";
import { useDesktopRootContext } from "./DesktopRootContext.ts";
import classes from "./DesktopWindow.module.scss";

export interface DesktopWindowProps {
	id: string;
}

export function DesktopWindow(props: DesktopWindowProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();
	const state = desktopRootContext.windowInstances[props.id]!;
	const Component = state.Component;
	const { windowOptions } = state.metadata;

	return (
		<RouterHost.Scope
			scopeId={props.id}
			scopeKey={state.metadata.appKey}
			initialHref={state.initialHref}
		>
			<UIWindow853
				id={props.id}
				open={state.open}
				onOpenChange={(next) => {
					if (next) {
						desktopRootContext.openWindow(props.id);
					} else {
						desktopRootContext.closeWindow(props.id);
					}
				}}
				size={state.size}
				onSizeChange={(next) => desktopRootContext.updateWindowSize(props.id, next)}
				position={state.position}
				onPositionChange={(next) => desktopRootContext.updateWindowPosition(props.id, next)}
				aspectRatio={windowOptions.aspectRatio}
				title={state.metadata.name}
				closeButtonProps={{
					"aria-label": `${state.metadata.name}窗口关闭`,
				}}
				popupProps={{
					variant: windowOptions.theme === "dark" ? "dark" : undefined,
				}}
				viewportProps={{ style: { overflow: "auto" } }}
				overlayScopeProps={{
					render: (props) => (
						<ScreenCaptureRoot {...props} canvasProps={{ class: classes.captureCanvas }} />
					),
				}}
			>
				<ErrorBoundary
					fallback={(error) => {
						console.error(error);
						return <p role="alert">“{state.metadata.name}”运行出现错误。</p>;
					}}
				>
					<Component />
				</ErrorBoundary>
			</UIWindow853>
		</RouterHost.Scope>
	);
}

export namespace DesktopWindow {
	export type Props = DesktopWindowProps;
}
