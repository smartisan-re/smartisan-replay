import { createResource, For, type JSX, splitProps } from "solid-js";
import IconItem from "@/components/IconItem";
import commonClasses from "../index.module.scss";

interface ThirdPartyIconListProps {
	onIconClick?: (icon: unknown) => void;
}

export default function ThirdPartyIconList(props: ThirdPartyIconListProps): JSX.Element {
	const [local, others] = splitProps(props, ["onIconClick"]);

	const [icons] = createResource(async () => {
		const module = await import("@/utils/icon-third-party");
		return module.getThirdPartyIconItems();
	});

	return (
		<div class={commonClasses.iconListGroup}>
			<For each={icons()}>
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
