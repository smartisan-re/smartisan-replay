import { createResource, For } from "solid-js";
import { loadSystemCommonIconGroups } from "../../-utils/icon-loader";
import commonClasses from "../route.module.scss";
import classes from "./index.module.scss";

export default function SystemCommonRoute() {
	const [iconGroups] = createResource(loadSystemCommonIconGroups);

	return (
		<div class={commonClasses.container}>
			<For each={iconGroups()}>
				{(iconGroup) => (
					<>
						<h4 class={commonClasses.tv_category_title}>{iconGroup.name}</h4>
						<div class={commonClasses.tv_pager_title_space} />
						<div class={classes.iconListGroup}>
							<For each={iconGroup.icons}>
								{(icon) => (
									<img
										width={256}
										height={256}
										title="系统通用图标"
										src={icon.src}
										loading="lazy"
									/>
								)}
							</For>
						</div>
					</>
				)}
			</For>
		</div>
	);
}
