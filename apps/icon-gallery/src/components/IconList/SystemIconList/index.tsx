import { createResource, For } from "solid-js";
import IconItem from "@/components/IconItem";
import commonClasses from "../index.module.scss";

export default function SystemIconListPage() {
	const [icons] = createResource(async () => {
		const module = await import("@/utils/icon-system");
		return module.getSystemIconItems();
	});

	return (
		<div class={commonClasses.iconListGroup}>
			<For each={icons() ?? []}>{(item) => <IconItem icon={item} />}</For>
		</div>
	);
}
