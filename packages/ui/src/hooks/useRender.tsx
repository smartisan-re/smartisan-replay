import { combineProps as solidCombineProps } from "@solid-primitives/props";
import { type Accessor, type JSX, mergeProps, type Ref } from "solid-js";
import { Dynamic } from "solid-js/web";
import { callHandler } from "../utils/callHandler.ts";

type MaybeAccessor<T> = T | Accessor<T>;

function access<T>(value: MaybeAccessor<T>): T {
	return typeof value === "function" ? (value as () => T)() : value;
}

export type IntrinsicTag = keyof JSX.IntrinsicElements;

export type PropsOf<Tag extends IntrinsicTag> = JSX.IntrinsicElements[Tag];

export type ElementOf<Tag extends IntrinsicTag> = Tag extends keyof HTMLElementTagNameMap
	? HTMLElementTagNameMap[Tag]
	: Tag extends keyof SVGElementTagNameMap
		? SVGElementTagNameMap[Tag]
		: Element;

type AnyProps = Record<string, any>;

type DataAttributes = {
	[Name in `data-${string}`]?: string | number | boolean | null | undefined;
};

function combineProps(...sources: AnyProps[]): AnyProps {
	const events: AnyProps = {};
	const eventSources = [...sources].reverse();
	const eventNames = new Set(
		sources
			.flatMap((source) => Object.keys(source))
			.filter((name) => name.startsWith("on") && name.length > 2),
	);

	for (const name of eventNames) {
		events[name] = (event: Event & { currentTarget: Element; target: Element }) => {
			for (const source of eventSources) {
				const handler = source[name];
				if (handler && callHandler(event, handler)) return;
			}
		};
	}

	// Only events run right-to-left and stop after preventDefault(); refs and other props keep their existing rules.
	return mergeProps(solidCombineProps(...sources), events);
}

export type RenderFunction<Tag extends IntrinsicTag> = (props: PropsOf<Tag>) => JSX.Element;

export type RenderProp<Tag extends IntrinsicTag = IntrinsicTag> = Tag | RenderFunction<Tag>;

/**
 * Renders an element whose tag (or component) is controlled by `render`.
 */
export function useRender<
	Tag extends IntrinsicTag = IntrinsicTag,
	Enabled extends boolean | undefined = undefined,
>(params: useRender.Parameters<Tag, Enabled>): useRender.ReturnValue<Tag, Enabled> {
	return ((extraProps = {} as PropsOf<Tag>) => {
		if (params.enabled !== undefined && access(params.enabled) === false) {
			return null;
		}

		const render = params.render;
		const tag = render as IntrinsicTag;

		const implicitProps = {
			...(render === "button" ? { type: "button" } : {}),
			...(render === "img" ? { alt: "" } : {}),
		};

		const mergedProps = combineProps(
			...[
				implicitProps,
				params.props as AnyProps,
				extraProps as AnyProps,
				{
					ref: params.ref,
					get class() {
						return params.class;
					},
					get children() {
						return params.children;
					},
				},
			].filter(Boolean),
		) as PropsOf<Tag>;

		if (typeof render === "function") {
			return render(mergedProps);
		}

		return <Dynamic component={tag} {...(mergedProps as AnyProps)} />;
	}) as useRender.ReturnValue<Tag, Enabled>;
}

export namespace useRender {
	export interface Parameters<Tag extends IntrinsicTag, Enabled extends boolean | undefined> {
		/**
		 * Required render target.
		 *
		 * Can be an intrinsic tag:
		 *
		 * ```tsx
		 * render: "button"
		 * render: "a"
		 * ```
		 *
		 * Or a render function:
		 *
		 * ```tsx
		 * render: (props) => <button {...props} />
		 * ```
		 */
		render: RenderProp<Tag>;

		/**
		 * Props spread onto the rendered element.
		 */
		props?: PropsOf<Tag>;

		/**
		 * Class applied to the rendered element.
		 */
		class?: string;

		/**
		 * Ref for the rendered element.
		 */
		ref?: Ref<ElementOf<Tag>>;

		/**
		 * Controls whether the element should render.
		 *
		 * @default true
		 */
		enabled?: MaybeAccessor<Enabled>;

		/**
		 * Children to render.
		 */
		children?: JSX.Element | ((...args: any[]) => JSX.Element);
	}

	export type ComponentProps<Tag extends IntrinsicTag> = Omit<PropsOf<Tag>, "ref" | "children"> &
		DataAttributes & {
			render?: RenderProp<Tag>;
			ref?: Ref<ElementOf<Tag>>;
			children?: JSX.Element | ((...args: any[]) => JSX.Element);
		};

	export type ReturnValue<Tag extends IntrinsicTag, Enabled extends boolean | undefined> = (
		props?: PropsOf<Tag>,
	) => Enabled extends false ? null : JSX.Element;
}
