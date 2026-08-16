import { type JSX } from "solid-js";

export interface CommunityAppsMetadata {
	id: string;
	icon: string;
	authorPhoto?: string;
	name: string;
	author: string;
	authorUrl: string;
	url?: string;
	images?: {
		src: string;
		width: number;
		height: number;
	}[];
	brief: string;
	description?: JSX.Element;
}
