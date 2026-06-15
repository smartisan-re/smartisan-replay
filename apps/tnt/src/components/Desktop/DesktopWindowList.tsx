import { For, type JSX } from "solid-js";
import { type DesktopWindowState, useDesktopRootContext } from "./DesktopRootContext.ts";
import { DesktopWindow as DesktopWindowComponent } from "./DesktopWindow.tsx";

export interface DesktopWindowListRenderState {
	windows: DesktopWindowState[];
}

export interface DesktopWindowListProps {
	children?: (state: DesktopWindowListRenderState) => JSX.Element;
}

export function DesktopWindowList(props: DesktopWindowListProps): JSX.Element {
	const desktopRootContext = useDesktopRootContext();

	const openedWindowList = (): DesktopWindowState[] => {
		const ids = desktopRootContext.creationOrder();
		const result: DesktopWindowState[] = [];
		for (const id of ids) {
			const instance = desktopRootContext.windowInstances[id];
			if (instance && instance.open) result.push(instance);
		}
		return result;
	};

	return (
		<>
			{props.children ? (
				props.children({
					get windows() {
						return openedWindowList();
					},
				})
			) : (
				<For each={desktopRootContext.creationOrder()}>
					{(id) => <DesktopWindowComponent id={id} />}
				</For>
			)}
		</>
	);
}

export namespace DesktopWindowList {
	export type Props = DesktopWindowListProps;
	export type RenderState = DesktopWindowListRenderState;
}
