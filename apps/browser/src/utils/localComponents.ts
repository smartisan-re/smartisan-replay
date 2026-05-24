import type { Component } from "solid-js";
import { HomePage } from "../components/HomePage";

export const localComponents = {
	newTab: HomePage,
} satisfies Record<string, Component>;

export type BrowserLocalComponentKey = keyof typeof localComponents;

export const DEFAULT_NEW_TAB_CONTENT = {
	kind: "local",
	componentKey: "newTab",
} as const satisfies { kind: "local"; componentKey: BrowserLocalComponentKey };
