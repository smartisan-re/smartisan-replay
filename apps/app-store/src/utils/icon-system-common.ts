import systemCommonIconList from "@sos/packages-icons/os_common_icon.json";
import { resolveIconUrl } from "./icon-assets";
import { basename, type Icon } from "./icon-shared";

interface CommonIconInfo {
	name: Record<string, string>;
	logo: string[];
}

export function getSystemCommonIconItems() {
	return Object.entries(systemCommonIconList as Record<string, CommonIconInfo>).map(
		([id, group]) => {
			const name = group.name?.zh_CN ?? group.name?.en_US ?? id;

			const icons = group.logo.map((url): Icon & { id: string } => {
				const filename = basename(url);
				const path = `os_common_icon/${filename}`;
				return {
					id: filename,
					name: name || "系统通用图标",
					path,
					src: resolveIconUrl(path)!,
					variants: [],
				};
			});

			return {
				id,
				name,
				icons,
			};
		},
	);
}
