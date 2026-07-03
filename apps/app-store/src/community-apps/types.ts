import { type JSX } from "solid-js";

export interface CommunityAppsMetadata {
	id: string;
	icon: string;
	name: string;
	author: string;
	authorUrl: string;
	url?: string;
	images?: string[];
	brief: string;
	description: JSX.Element;
}
