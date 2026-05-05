import IconItem from "@sos/app-icon-gallery/components/IconItem";
import type { Icon } from "@sos/app-icon-gallery/utils/icon-shared.ts";
import { createResource, For, type JSX, splitProps } from "solid-js";
import commonClasses from "../index.module.scss";

interface SystemIconListPageProps {
	onIconClick: (icon: Icon) => void;
}

export default function SystemIconListPage(props: SystemIconListPageProps): JSX.Element {
	const [local, others] = splitProps(props, ["onIconClick"]);

	const [icons] = createResource(async () => {
		const module = await import("@sos/app-icon-gallery/utils/icon-system");
		return module.getSystemIconItems();
	});

	return (
		<div class={commonClasses.iconListGroup}>
			<For each={icons() ?? []}>
				{(icon) => (
					<IconItem
						icon={icon}
						onClick={() => {
							local.onIconClick(icon);
						}}
					/>
				)}
			</For>
		</div>
	);
}
