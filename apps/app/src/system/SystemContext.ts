import type { AppType } from "@sos/app/types";
import { type Component, createContext } from "solid-js";

export interface AppEntry {
	metadata: AppType.Metadata;
	Component: Component;
}

export interface SystemContextValue {
	apps: {
		getById: (id: string) => AppEntry | undefined;
		getByKey: (appKey: string) => AppEntry | undefined;
		parseUrl: (href: string) => { appKey: string; href: string } | undefined;
	};
}

export const SystemContext = createContext<SystemContextValue>();
