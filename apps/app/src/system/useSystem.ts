import { useContext } from "solid-js";
import { SystemContext, type SystemContextValue } from "./SystemContext.ts";

export function useSystem(): SystemContextValue {
	const system = useContext(SystemContext);
	if (!system) throw new Error("useSystem must be used within SystemProvider");
	return system;
}
