import { mergeRefs } from "@solid-primitives/refs";
import {
	createRenderEffect,
	createSignal,
	type JSX,
	mergeProps,
	onCleanup,
	splitProps,
} from "solid-js";
import { useRender } from "../../hooks/useRender.tsx";
import { useDrawerProviderContext } from "./DrawerProviderContext.tsx";

export interface DrawerIndentProps extends useRender.ComponentProps<"div"> {}

/** Wraps the app UI and exposes drawer activity and swipe progress for indentation styling. */
export function DrawerIndent(props: DrawerIndentProps): JSX.Element {
	const provider = useDrawerProviderContext();
	const [indentElement, setIndentElement] = createSignal<HTMLElement>();
	const [local, others] = splitProps(props, [
		"children",
		"class",
		"ref",
		"render",
		"style",
		"data-active",
		"data-inactive",
	]);

	createRenderEffect(() => {
		const element = indentElement();
		if (!element) return;
		const swipeProgress = provider?.visualState.swipeProgress() ?? 0;
		const frontmostHeight = provider?.visualState.frontmostHeight() ?? 0;
		element.style.setProperty(
			"--drawer-swipe-progress",
			swipeProgress > 0 ? `${swipeProgress}` : "0",
		);
		if (frontmostHeight > 0) {
			element.style.setProperty("--drawer-height", `${frontmostHeight}px`);
		} else {
			element.style.removeProperty("--drawer-height");
		}
	});

	onCleanup(() => {
		const element = indentElement();
		element?.style.setProperty("--drawer-swipe-progress", "0");
		element?.style.removeProperty("--drawer-height");
	});

	const element = useRender({
		get render() {
			return local.render ?? "div";
		},
		get class() {
			return local.class;
		},
		ref: mergeRefs((element: HTMLDivElement) => setIndentElement(element), local.ref),
		get children() {
			return local.children;
		},
		props: mergeProps(others, {
			get style() {
				return mergeDefaultIndentStyle(local.style);
			},
			get ["data-active"]() {
				return provider?.active() ? "" : undefined;
			},
			get ["data-inactive"]() {
				return provider?.active() ? undefined : "";
			},
		}),
	});

	return <>{element()}</>;
}

function mergeDefaultIndentStyle(
	style: JSX.CSSProperties | string | undefined,
): JSX.CSSProperties | string {
	return typeof style === "string"
		? `--drawer-swipe-progress:0;${style}`
		: { "--drawer-swipe-progress": "0", ...style };
}

export namespace DrawerIndent {
	export type Props = DrawerIndentProps;
}
