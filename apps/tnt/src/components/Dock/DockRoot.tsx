import { Animation } from "@sos/ui/primitive";
import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { EqualSidesLayout } from "./components/EqualSidesLayout";
import classes from "./index853.module.scss";

const MIN_WHEEL_STEP_PX = 40;

export interface DockRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DockRoot(props: DockRootProps) {
	const [local, others] = splitProps(props, ["class", "children"]);
	let viewport!: HTMLDivElement;
	let content!: HTMLDivElement;
	let wheelGesture: { targetLeft: number | null; timeStamp: number } | undefined;

	function handleWheel(event: WheelEvent) {
		const { deltaMode, deltaX, deltaY } = event;
		if (event.ctrlKey || event.shiftKey) {
			wheelGesture = undefined;
			return;
		}

		const timeStamp = performance.now();
		const previous =
			wheelGesture && timeStamp - wheelGesture.timeStamp <= 150 ? wheelGesture : undefined;
		// 只转换明显的纵向滚轮步进。出现横滑或细小增量后，整段手势都交给浏览器。
		const discrete =
			deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
			(Number.isInteger(deltaY) && Math.abs(deltaY) >= MIN_WHEEL_STEP_PX);
		if (!event.cancelable || deltaX !== 0 || !discrete || previous?.targetLeft === null) {
			wheelGesture = { timeStamp, targetLeft: null };
			return;
		}

		const { scrollLeft, scrollWidth, clientWidth } = viewport;
		const maxLeft = scrollWidth - clientWidth;
		if (maxLeft === 0 || (deltaY < 0 ? scrollLeft <= 0 : Math.ceil(scrollLeft) >= maxLeft)) {
			wheelGesture = undefined;
			return;
		}

		let distance = deltaY;
		if (deltaMode === WheelEvent.DOM_DELTA_LINE) {
			distance *= parseFloat(getComputedStyle(viewport).lineHeight);
		} else if (deltaMode === WheelEvent.DOM_DELTA_PAGE) {
			distance *= clientWidth;
		}

		const targetLeft = Math.min(
			maxLeft,
			Math.max(0, (previous?.targetLeft ?? scrollLeft) + distance),
		);
		wheelGesture = { timeStamp, targetLeft };
		event.preventDefault();
		viewport.scrollTo({ left: targetLeft });
	}

	return (
		<EqualSidesLayout.Root class={clsx(classes.root, local.class)} {...others}>
			<EqualSidesLayout.Leading class={classes.function_layout_left_new}>
				<button class={classes.search_view}>搜索</button>
				<button class={classes.function_tasks_btn} />
			</EqualSidesLayout.Leading>

			<EqualSidesLayout.Center>
				{/* WebKit 在同一元素上使用 anchor-size() 和容器查询时，100cqi 会按整个 Dock 的宽度计算。
				    将查询容器放在内层，确保图标列表按左右避让后的可用宽度折叠。 */}
				<div class={classes.quick_use_layout}>
					<Animation.ScrollTimeline.Root
						axis="inline"
						contentElement={() => content}
						ref={viewport}
						class={classes.h_list_view}
						onWheel={handleWheel}
					>
						<Animation.ScrollTimeline.Item
							timeline="scroll"
							// @ts-expect-error Item is typed as a div, but useRender supports button at runtime.
							render="button"
							class={classes.left_dot}
							aria-label="向前滚动"
							onClick={() => viewport.scrollTo({ left: 0, behavior: "smooth" })}
						>
							<span class={classes.dotGroup}>
								<span />
								<span />
								<span />
							</span>
						</Animation.ScrollTimeline.Item>
						<div ref={content} class={classes.h_list_view_content}>
							{local.children}
						</div>
						<Animation.ScrollTimeline.Item
							timeline="scroll"
							// @ts-expect-error Item is typed as a div, but useRender supports button at runtime.
							render="button"
							class={classes.right_dot}
							aria-label="向后滚动"
							onClick={() => viewport.scrollTo({ left: viewport.scrollWidth, behavior: "smooth" })}
						>
							<span class={classes.dotGroup}>
								<span />
								<span />
								<span />
							</span>
						</Animation.ScrollTimeline.Item>
					</Animation.ScrollTimeline.Root>
				</div>
			</EqualSidesLayout.Center>

			<EqualSidesLayout.Trailing class={classes.function_layout_right_new}>
				<button class={clsx(classes.function_showpills_btn)} />
				<button class={clsx(classes.function_home_btn)} aria-label="回到桌面" />
			</EqualSidesLayout.Trailing>
		</EqualSidesLayout.Root>
	);
}

export namespace DockRoot {
	export type Props = DockRootProps;
}
