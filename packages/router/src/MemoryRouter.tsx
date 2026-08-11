import {
	MemoryRouter as SolidMemoryRouter,
	type MemoryRouterProps as SolidMemoryRouterProps,
} from "@solidjs/router";
import type { JSX } from "solid-js";

type MemoryRouterProps = Omit<SolidMemoryRouterProps, "children" | "explicitLinks" | "rootLoad"> & {
	children?: JSX.Element;
};

export function MemoryRouter(props: MemoryRouterProps) {
	return <SolidMemoryRouter explicitLinks {...props} />;
}
