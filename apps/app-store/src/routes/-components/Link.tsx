import { mergeRefs } from "@solid-primitives/refs";
import { A, type AnchorProps } from "@solidjs/router";
import { splitProps } from "solid-js";

/**
 * `<A>` 会给 `<a>` 加上 `link` 属性,
 * 导致宿主 @sos/app Router 的全局点击代理也把它当自己的链接,触发浏览器跳转。
 * 宿主开启 `explicitLinks` 后会跳过没有 `link` 的 `<a>`,
 * 所以这里在挂载时把该属性去掉。
 *
 * 注意:`<A>` 的 JSX 顺序是 `<a {...rest} ... link>`,ref 在 spread 阶段
 * 就执行,当场移除会被随后字面量的 `link` 覆盖。用 `queueMicrotask` 推到
 * 本轮同步赋值之后即可,微任务会在任何点击事件前 flush。
 */
export default function Link(props: AnchorProps) {
	const [local, others] = splitProps(props, ["ref"]);
	return (
		<A
			{...others}
			ref={mergeRefs((el) => {
				queueMicrotask(() => el.removeAttribute("link"));
			}, local.ref)}
		/>
	);
}
