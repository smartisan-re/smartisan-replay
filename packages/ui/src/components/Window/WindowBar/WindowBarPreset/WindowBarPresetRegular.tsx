import { splitProps } from "solid-js";
import { WindowDragRegion } from "../../WindowDragRegion.tsx";
import { WindowBar } from "../index.ts";

export interface WindowBarPresetRegularProps {
	rootProps?: WindowBar.Root.Props;
	contentProps?: WindowBar.Content.Props;
	returnProps?: WindowBar.Return.Props;
	dragRegionProps?: WindowDragRegion.Props;
	titleProps?: WindowBar.Title.Props;
	pinProps?: WindowBar.Pin.Props;
	moreProps?: WindowBar.More.Props;
	separatorProps?: WindowBar.Separator.Props;
	minimizeProps?: WindowBar.Minimize.Props;
	maximizeProps?: WindowBar.Maximize.Props;
	closeProps?: WindowBar.Close.Props;
}

export function WindowBarPresetRegular(props: WindowBarPresetRegularProps) {
	const [local] = splitProps(props, [
		"rootProps",
		"dragRegionProps",
		"contentProps",
		"returnProps",
		"titleProps",
		"pinProps",
		"moreProps",
		"separatorProps",
		"minimizeProps",
		"maximizeProps",
		"closeProps",
	]);

	return (
		<WindowBar.Root {...local.rootProps}>
			<WindowDragRegion {...local.dragRegionProps} />
			<WindowBar.Content {...local.contentProps}>
				<WindowBar.Return {...local.returnProps} />
				<WindowBar.Title {...local.titleProps} />
				<WindowBar.Pin {...local.pinProps} />
				<WindowBar.More {...local.moreProps} />
				<WindowBar.Separator {...local.separatorProps} />
				<WindowBar.Minimize {...local.minimizeProps} />
				<WindowBar.Maximize {...local.maximizeProps} />
				<WindowBar.Close {...local.closeProps} />
			</WindowBar.Content>
		</WindowBar.Root>
	);
}

export namespace WindowBarPresetRegular {
	export type Props = WindowBarPresetRegularProps;
}
