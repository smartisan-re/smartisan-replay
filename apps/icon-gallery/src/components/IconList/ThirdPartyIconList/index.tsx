import IconItem from "@sos/app-icon-gallery/components/IconItem";
import type { Icon } from "@sos/app-icon-gallery/utils/icon-shared.ts";
import { createMemo, createResource, For, type JSX, splitProps } from "solid-js";
import commonClasses from "../index.module.scss";

interface ThirdPartyIconListProps {
	onIconClick: (icon: Icon) => void;
	keyword?: string;
}

export default function ThirdPartyIconList(props: ThirdPartyIconListProps): JSX.Element {
	const [local, others] = splitProps(props, ["onIconClick", "keyword"]);

	const [icons] = createResource(async () => {
		const module = await import("@sos/app-icon-gallery/utils/icon-third-party");
		return module.getThirdPartyIconItems();
	});

	const filteredIcons = createMemo(() => {
		const localIcons = icons() ?? [];
		if (!local.keyword) return localIcons;
		const keyword = local.keyword.toLowerCase();
		return localIcons.filter((icon) => icon.name.toLowerCase().includes(keyword));
	});

	return (
		<div class={commonClasses.iconListGroup}>
			<For each={filteredIcons()}>
				{(item) => (
					<IconItem
						icon={item}
						onClick={() => {
							local.onIconClick(item);
						}}
					/>
				)}
			</For>
		</div>
	);
}
