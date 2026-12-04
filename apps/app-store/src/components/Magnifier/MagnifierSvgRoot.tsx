import { mergeRefs } from "@solid-primitives/refs";
import { useRender } from "@sos/ui";
import { createContext, createSignal, onCleanup, onMount, splitProps, useContext } from "solid-js";

function createSvgState() {
	const [bounds, setBounds] = createSignal({ width: 0, height: 0 });
	return { bounds, setBounds };
}

const SvgContext = createContext<ReturnType<typeof createSvgState>>();

export function useSvgContext() {
	return useContext(SvgContext)!;
}

export function MagnifierSvgRoot(props: useRender.ComponentProps<"div">) {
	const [local, others] = splitProps(props, ["render", "ref", "class", "children"]);
	const context = createSvgState();
	let element!: HTMLDivElement;
	onMount(() => {
		const observer = new ResizeObserver(() => {
			context.setBounds({ width: element.clientWidth, height: element.clientHeight });
		});
		observer.observe(element);
		onCleanup(() => observer.disconnect());
	});
	const render = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((node: HTMLDivElement) => {
			element = node;
		}, local.ref),
		get children() {
			return local.children;
		},
		props: others,
	});
	return <SvgContext.Provider value={context}>{render()}</SvgContext.Provider>;
}
