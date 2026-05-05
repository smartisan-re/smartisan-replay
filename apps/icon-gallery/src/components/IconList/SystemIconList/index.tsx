import { createResource, For, type JSX, splitProps } from "solid-js";
import IconItem from "@/components/IconItem";
import type { Icon } from "@/utils/icon-shared.ts";
import commonClasses from "../index.module.scss";

interface SystemIconListPageProps {
	onIconClick: (icon: Icon) => void;
}

export default function SystemIconListPage(props: SystemIconListPageProps): JSX.Element {
	const [local, others] = splitProps(props, ["onIconClick"]);

	const [icons] = createResource(async () => {
		const module = await import("@/utils/icon-system");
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
