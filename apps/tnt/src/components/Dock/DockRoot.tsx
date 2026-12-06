import clsx from "clsx";
import { type JSX, splitProps } from "solid-js";
import { EqualSidesLayout } from "./components/EqualSidesLayout";
import classes from "./index853.module.scss";

export interface DockRootProps extends JSX.HTMLAttributes<HTMLDivElement> {}

export function DockRoot(props: DockRootProps) {
	const [local, others] = splitProps(props, ["class", "children"]);
	let viewport!: HTMLDivElement;
	let wheelGesture: { targetLeft: number; timeStamp: number } | undefined;

	function handleWheel(event: WheelEvent) {
		const { deltaMode, deltaX, deltaY, timeStamp } = event;
		if (
			event.ctrlKey ||
			event.shiftKey ||
			!event.cancelable ||
			Math.abs(deltaY) <= Math.abs(deltaX)
		) {
			wheelGesture = undefined;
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

		const previousTarget =
			wheelGesture && timeStamp - wheelGesture.timeStamp <= 150
				? wheelGesture.targetLeft
				: scrollLeft;
		const targetLeft = Math.min(maxLeft, Math.max(0, previousTarget + distance));
		wheelGesture = { targetLeft, timeStamp };
		event.preventDefault();
		viewport.scrollTo({ left: targetLeft });
	}

	return (
		<EqualSidesLayout.Root class={clsx(classes.root, local.class)} {...others}>
			<EqualSidesLayout.Leading class={classes.function_layout_left_new}>
				<button class={classes.search_view}>搜索</button>
				<button class={classes.function_tasks_btn} />
			</EqualSidesLayout.Leading>

			<EqualSidesLayout.Center class={classes.quick_use_layout}>
				<div ref={viewport} class={clsx(classes.h_list_view)} onWheel={handleWheel}>
					<button
						type="button"
						class={classes.left_dot}
						aria-label="向前滚动"
						onClick={() => viewport.scrollTo({ left: 0, behavior: "smooth" })}
					>
						<span class={classes.dotGroup}>
							<span />
							<span />
							<span />
						</span>
					</button>
					<div class={classes.h_list_view_content}>{local.children}</div>
					<button
						type="button"
						class={classes.right_dot}
						aria-label="向后滚动"
						onClick={() => viewport.scrollTo({ left: viewport.scrollWidth, behavior: "smooth" })}
					>
						<span class={classes.dotGroup}>
							<span />
							<span />
							<span />
						</span>
					</button>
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
