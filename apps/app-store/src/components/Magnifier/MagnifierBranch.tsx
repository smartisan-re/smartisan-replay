import { type JSX, Show } from "solid-js";
import { useMagnifierContext } from "./MagnifierRoot.tsx";
import type { MagnifierParameters } from "./parameters.ts";

type Backend = MagnifierParameters["backend"];

export function MagnifierBranch(props: { backend: Backend; children: JSX.Element }) {
	const root = useMagnifierContext();
	return <Show when={props.backend === root.parameters.backend}>{props.children}</Show>;
}
