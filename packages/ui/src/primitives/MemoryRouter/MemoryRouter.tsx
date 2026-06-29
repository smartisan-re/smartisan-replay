import { MemoryRouter as SolidMemoryRouter, type MemoryRouterProps } from "@solidjs/router";

export function MemoryRouter(props: Omit<MemoryRouterProps, "explicitLinks">) {
	return <SolidMemoryRouter explicitLinks {...props} />;
}
