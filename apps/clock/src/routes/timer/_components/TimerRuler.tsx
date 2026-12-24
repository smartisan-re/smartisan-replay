import {
	createComputed,
	createEffect,
	createMemo,
	createSignal,
	For,
	on,
	onCleanup,
	onMount,
} from "solid-js";
import type { TimerStatus } from "../../../components/TimerProvider";
import { useTimerRulerResetMotion } from "../_hooks/useTimerRulerResetMotion";
import { formatTimerTime } from "../_utils/time";
import classes from "./TimerRuler.module.scss";

const minutes = Array.from({ length: 61 }, (_, minute) => minute);

interface TimerRulerProps {
	/** 剩余时间，单位秒；表盘范围为 0 到 60 分钟。 */
	value: number;
	status: TimerStatus;
	onAdjustmentStart: () => void;
	onValueChange: (totalSeconds: number) => void;
	onAdjustmentEnd: () => void;
}

export default function TimerRuler(props: TimerRulerProps) {
	let root!: HTMLDivElement;
	let scroller!: HTMLDivElement;
	let tape!: HTMLDivElement;
	let firstMark!: HTMLDivElement;
	let lastMark!: HTMLDivElement;
	const elements: HTMLDivElement[] = [];
	const targetMinute = createMemo(() => Math.min(60, Math.ceil(props.value / 60)));
	const [anchorMinute, setAnchorMinute] = createSignal(targetMinute());
	const [motionRemaining, setMotionRemaining] = createSignal(0);
	const [interaction, setInteraction] = createSignal<"armed" | "adjusting">();
	const [dragging, setDragging] = createSignal(false);
	let pointer: { id: number; x: number; left: number; mouse: boolean } | undefined;
	let dragged = false;
	let keyHeld = false;
	let scrollPending = false;
	let supportsScrollEnd = false;
	let endTimeout: ReturnType<typeof setTimeout> | undefined;
	let minuteWidth = 0;
	let zeroOffset = 0;
	let programmaticLeft = 0;
	let previewSeconds: number | undefined;
	const resetMotion = useTimerRulerResetMotion({
		status: () => props.status,
		tape: () => tape,
	});

	createComputed(
		on(
			() => props.status,
			(status, previous) => {
				if (status !== "running" && status !== "paused") {
					setMotionRemaining(0);
					return;
				}
				// 进入页面或开始新倒计时时定位一次；暂停、继续保留 CSS 动画进度。
				if (previous !== "running" && previous !== "paused") {
					setMotionRemaining(props.value * 1000);
				}
			},
		),
	);
	const visualStyle = createMemo(() => {
		const reset = resetMotion.motion();
		return {
			"--ruler-anchor-minute": anchorMinute(),
			"--ruler-motion-remaining": `${motionRemaining()}ms`,
			"--ruler-reset-progress": reset?.progress ?? 0,
		};
	});

	function measure() {
		// 锚点的 offsetParent 是 scroller，坐标包含两侧留白；首尾间距避免单格取整误差累积。
		minuteWidth = (elements[60]!.offsetLeft - elements[0]!.offsetLeft) / 60;
		zeroOffset = snapLeft(0);
	}

	function currentMinute() {
		return Math.max(0, Math.min(60, (scroller.scrollLeft - zeroOffset) / minuteWidth));
	}

	function snapLeft(minute: number) {
		const element = elements[minute]!;
		return element.offsetLeft + element.offsetWidth / 2 - scroller.clientWidth / 2;
	}

	function syncMinute(minute: number) {
		// 滚动和画层补偿在同一次提交中更新，不给跨分钟的校准加平滑过渡。
		setAnchorMinute(minute);
		scroller.scrollTo({ left: snapLeft(minute) });
		programmaticLeft = scroller.scrollLeft;
	}

	function armInteraction() {
		if (interaction()) return;
		if (resetMotion.motion()) {
			// 从当前可见位置接管复位过渡，不能使用仍停留在旧锚点的 scrollLeft。
			const geometry = visualGeometry();
			const bounds = root.getBoundingClientRect();
			const minute = Math.max(
				0,
				Math.min(
					60,
					Math.round((bounds.left + bounds.width / 2 - geometry.start) / geometry.width),
				),
			);
			setInteraction("adjusting");
			resetMotion.finishReset();
			props.onAdjustmentStart();
			previewSeconds = minute * 60;
			props.onValueChange(previewSeconds);
			syncMinute(minute);
			return;
		}
		previewSeconds = undefined;
		setInteraction("armed");
	}

	function beginAdjustment() {
		if (interaction() === "adjusting") return;
		setInteraction("adjusting");
		props.onAdjustmentStart();
	}

	function updatePreview() {
		const seconds = Math.round(currentMinute()) * 60;
		if (seconds === previewSeconds) return;
		previewSeconds = seconds;
		props.onValueChange(seconds);
	}

	function handleScrollEnd() {
		if (!interaction()) return;
		scrollPending = false;
		if (pointer || keyHeld) return;
		clearTimeout(endTimeout);
		if (interaction() === "adjusting") {
			updatePreview();
			props.onAdjustmentEnd();
		}
		setInteraction(undefined);
	}

	function scheduleScrollEnd() {
		clearTimeout(endTimeout);
		if (supportsScrollEnd && scrollPending) return;
		// 旧 Safari 用滚动静默判断结束；不是吸附动画的时长。
		endTimeout = setTimeout(handleScrollEnd, 150);
	}

	function handleScroll() {
		if (!interaction()) {
			programmaticLeft = scroller.scrollLeft;
			return;
		}
		// 输入事件之前排队的程序滚动不应被当作用户调整。
		if (interaction() === "armed" && Math.abs(scroller.scrollLeft - programmaticLeft) < 1) {
			return;
		}
		scrollPending = true;
		beginAdjustment();
		updatePreview();
		scheduleScrollEnd();
	}

	function chooseMinute(minute: number) {
		armInteraction();
		const left = snapLeft(minute);
		if (Math.abs(scroller.scrollLeft - left) < 1) {
			beginAdjustment();
			updatePreview();
			handleScrollEnd();
		} else {
			scroller.scrollTo({ left, behavior: "smooth" });
			scheduleScrollEnd();
		}
	}

	function visualGeometry() {
		const first = firstMark.getBoundingClientRect();
		const last = lastMark.getBoundingClientRect();
		return { start: first.left + first.width / 2, width: (last.left - first.left) / 60 };
	}

	function handleClick(event: MouseEvent) {
		if (dragged) return;
		// 点击按实际绘制的位置取刻度，而不是透明锚点；画层可能正在平移。
		const geometry = visualGeometry();
		const minute = Math.round((event.clientX - geometry.start) / geometry.width);
		chooseMinute(Math.max(0, Math.min(60, minute)));
	}

	function handleResetTransitionEnd(event: TransitionEvent) {
		if (event.target !== tape || event.propertyName !== "translate") return;
		resetMotion.finishReset();
	}

	function handleWheel(event: WheelEvent) {
		armInteraction();
		// 普通鼠标的竖向滚轮也可操作横向刻度；触控板横向滚动保留原生行为。
		if (Math.abs(event.deltaY) > Math.abs(event.deltaX)) {
			event.preventDefault();
			const unit =
				event.deltaMode === 1 ? minuteWidth : event.deltaMode === 2 ? scroller.clientWidth : 1;
			scroller.scrollBy({ left: event.deltaY * unit, behavior: "smooth" });
		}
		scheduleScrollEnd();
	}

	function handlePointerDown(event: PointerEvent) {
		if (event.button !== 0) return;
		armInteraction();
		dragged = false;
		pointer = {
			id: event.pointerId,
			x: event.clientX,
			left: scroller.scrollLeft,
			mouse: event.pointerType === "mouse",
		};
		if (pointer.mouse) {
			root.focus({ preventScroll: true });
			setDragging(true);
		}
	}

	function handlePointerMove(event: PointerEvent) {
		if (!pointer?.mouse || pointer.id !== event.pointerId) return;
		const delta = pointer.x - event.clientX;
		if (delta === 0) return;
		// 真正开始拖动后再捕获，保留未拖动时对刻度节点的原生点击。
		if (!dragged) scroller.setPointerCapture(event.pointerId);
		dragged = true;
		scroller.scrollLeft = pointer.left + delta;
	}

	function handlePointerEnd(event: PointerEvent) {
		if (pointer?.id !== event.pointerId) return;
		const mouse = pointer.mouse;
		pointer = undefined;
		setDragging(false);
		if (mouse && dragged) {
			scroller.scrollTo({
				left: snapLeft(Math.round(currentMinute())),
				behavior: "smooth",
			});
		}
		scheduleScrollEnd();
	}

	function handleKeyDown(event: KeyboardEvent) {
		const minute = Math.round(currentMinute());
		let next: number;
		switch (event.key) {
			case "ArrowLeft":
				next = Math.max(0, minute - 1);
				break;
			case "ArrowRight":
				next = Math.min(60, minute + 1);
				break;
			case "Home":
				next = 0;
				break;
			case "End":
				next = 60;
				break;
			default:
				return;
		}
		event.preventDefault();
		keyHeld = true;
		chooseMinute(next);
	}

	function handleKeyUp(event: KeyboardEvent) {
		if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
		keyHeld = false;
		scheduleScrollEnd();
	}

	onMount(() => {
		supportsScrollEnd = "onscrollend" in scroller;
		if (supportsScrollEnd) scroller.addEventListener("scrollend", handleScrollEnd);
		measure();
		createEffect(
			on([targetMinute, interaction, resetMotion.motion], ([minute, interaction, reset]) => {
				// 复位过渡期间保留旧锚点；结束后再同步零锚点和画层补偿。
				if (!interaction && !reset) syncMinute(minute);
			}),
		);
		// 缩放只更新输入换算；原生 snap 负责重新对齐原来的锚点。
		const observer = new ResizeObserver(measure);
		observer.observe(scroller);
		observer.observe(elements[0]!);
		onCleanup(() => {
			clearTimeout(endTimeout);
			observer.disconnect();
			scroller.removeEventListener("scrollend", handleScrollEnd);
			// 离开路由时提交已预览的值，不让后台计时停留在调整中。
			if (interaction() === "adjusting") props.onAdjustmentEnd();
		});
	});

	return (
		<div
			ref={root}
			class={classes.root}
			data-interaction={interaction()}
			data-status={props.status}
			data-reset-motion={resetMotion.motion()?.phase}
			data-dragging={dragging() ? "" : undefined}
			style={visualStyle()}
			role="slider"
			aria-label="倒计时时长，单位分钟"
			aria-orientation="horizontal"
			aria-valuemin={0}
			aria-valuemax={60}
			aria-valuenow={Math.min(props.value / 60, 60)}
			aria-valuetext={formatTimerTime(props.value * 1000)}
			tabIndex={0}
			onKeyDown={handleKeyDown}
			onKeyUp={handleKeyUp}
			onBlur={() => {
				if (!keyHeld) return;
				keyHeld = false;
				scheduleScrollEnd();
			}}
		>
			<div
				ref={scroller}
				class={classes.scroller}
				onScroll={handleScroll}
				onWheel={handleWheel}
				onPointerDown={handlePointerDown}
				onPointerMove={handlePointerMove}
				onPointerUp={handlePointerEnd}
				onPointerCancel={handlePointerEnd}
				onLostPointerCapture={handlePointerEnd}
				onClick={handleClick}
			>
				{/* 独立锚点不参与视觉平移，布局与原版刻度一致。 */}
				<div class={classes.snapAnchors} aria-hidden="true">
					<For each={minutes}>
						{(minute) => (
							<div ref={(element) => (elements[minute] = element)} class={classes.snapAnchor} />
						)}
					</For>
				</div>
				<div
					ref={tape}
					class={classes.tape}
					aria-hidden="true"
					onTransitionEnd={handleResetTransitionEnd}
				>
					<div class={classes.background} aria-hidden="true">
						<div class={classes.outside} />
						<div class={classes.range} />
						<div class={classes.outside} />
					</div>
					<div class={classes.minutes} aria-hidden="true">
						<For each={minutes}>
							{(minute) => (
								<div
									class={classes.minute}
									ref={(element) => {
										if (minute === 0) firstMark = element;
										if (minute === 60) lastMark = element;
									}}
								>
									<span class={classes.number}>{minute}</span>
								</div>
							)}
						</For>
						<span class={classes.blank} aria-hidden="true" />
					</div>
				</div>
			</div>
			<div class={classes.indicator} aria-hidden="true" />
			<div class={classes.frame} aria-hidden="true" />
		</div>
	);
}
