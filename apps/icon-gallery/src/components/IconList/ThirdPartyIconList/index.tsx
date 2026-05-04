import { createResource, For } from "solid-js";
import IconItem from "@/components/IconItem";
import commonClasses from "../index.module.scss";

export default function ThirdPartyIconList() {
	const [icons] = createResource(async () => {
		const module = await import("@/utils/icon-third-party");
		return module.getThirdPartyIconItems();
	});

	return (
		<div class={commonClasses.iconListGroup}>
			<For each={icons()}>{(item) => <IconItem icon={item} />}</For>
		</div>
	);
}
