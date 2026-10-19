import { createComputed, createMemo, createSignal, type JSX, on, splitProps } from "solid-js";
import { useAlarm } from "../../components/AlarmProvider";
import { useStopwatch } from "../../components/StopwatchProvider";
import { useTimer } from "../../components/TimerProvider";
import { useWorldClock } from "../../components/WorldClockProvider";
import { parseAlarmTime } from "../../utils/alarm";
import { useClockPageMotion } from "../_hooks/useClockPageMotion";
import { useStopwatchResetMotion } from "../_hooks/useStopwatchResetMotion";
import { useTimerResetMotion } from "../_hooks/useTimerResetMotion";
import classes from "./MiddleClock.module.scss";
import StopwatchStatusIcon from "./StopwatchStatusIcon";

export type MiddleClockMode = "alarm" | "stopwatch" | "timer" | "worldclock";

interface MiddleClockProps extends JSX.HTMLAttributes<HTMLDivElement> {
	mode: MiddleClockMode;
}

interface ClockHandAngles {
	hour: number;
	minute: number;
	second: number;
	alarm?: number;
}

interface SecondHandMotion {
	tick: number;
	mode: MiddleClockMode;
	angle: number;
	animate: boolean;
}

function calculateTimeAngles(timestamp: number): ClockHandAngles {
	const time = new Date(timestamp);
	const seconds = time.getSeconds();
	const minutes = time.getMinutes() + seconds / 60;
	const hours = (time.getHours() % 12) + minutes / 60;

	return {
		hour: hours * 30,
		minute: minutes * 6,
		second: seconds * 6,
	};
}

function getVariant(timestamp: number): "light" | "dark" {
	// 使用原版缺少日出日落数据时的兜底规则。
	const hour = new Date(timestamp).getHours();
	return hour >= 18 || hour < 6 ? "dark" : "light";
}

export function MiddleClock(props: MiddleClockProps) {
	const [local, others] = splitProps(props, ["mode", "style"]);
	const worldClock = useWorldClock();
	const alarmClock = useAlarm();
	const stopwatch = useStopwatch();
	const timer = useTimer();
	let root: HTMLDivElement | undefined;
	let minuteHand!: HTMLDivElement;
	let secondHand!: HTMLDivElement;
	const clockPageMotion = useClockPageMotion({
		mode: () => local.mode,
		stopwatchRunning: () => stopwatch.status() === "running",
		timerRunning: () => timer.status() === "running",
		root: () => root,
	});
	const mode = clockPageMotion.mode;
	const stopwatchReset = useStopwatchResetMotion({
		active: () => mode() === "stopwatch",
		status: stopwatch.status,
		hand: () => secondHand,
	});
	const timerReset = useTimerResetMotion({
		active: () => mode() === "timer",
		status: timer.status,
		hand: () => minuteHand,
	});
	const [stopwatchElapsedMs, setStopwatchElapsedMs] = createSignal(0);
	createComputed(
		on([mode, stopwatch.status], ([mode, status], previous) => {
			if (mode !== "stopwatch" || status === "idle") {
				setStopwatchElapsedMs(0);
				return;
			}

			// 进入页面或开始时定位一次，进出场不重启计时；暂停、继续保留进度。
			if (previous?.[0] !== "stopwatch" || previous?.[1] === "idle") {
				setStopwatchElapsedMs(stopwatch.elapsed());
			}
		}),
	);
	const [timerRemainingMs, setTimerRemainingMs] = createSignal(0);
	createComputed(
		on([mode, timer.status], ([mode, status], previous) => {
			if (mode !== "timer" || (status !== "running" && status !== "paused")) {
				setTimerRemainingMs(0);
				return;
			}

			// 进入页面或启动新的倒计时时定位一次；进出场不重启动画。
			if (
				previous?.[0] !== "timer" ||
				(previous?.[1] !== "running" && previous?.[1] !== "paused")
			) {
				setTimerRemainingMs(timer.remaining());
			}
		}),
	);
	const [secondHandResetTick, setSecondHandResetTick] = createSignal<number | null>(null);
	const secondTick = createMemo(() => {
		// 走秒与进出场是独立的旋转，页面过渡期间也持续更新时间。
		switch (mode()) {
			case "worldclock":
				return Math.floor(worldClock.now() / 1000);
			case "alarm":
				return Math.floor(alarmClock.now() / 1000);
			default:
				return null;
		}
	});
	const secondMotion = createMemo<SecondHandMotion | null>((previous) => {
		const tick = secondTick();
		if (tick === null) return null;

		const currentMode = mode();
		const animate =
			secondHandResetTick() !== tick &&
			previous !== null &&
			previous.mode === currentMode &&
			tick === previous.tick + 1;

		return {
			tick,
			mode: currentMode,
			// 跨分钟先走完 354° → 360°，过渡结束后归零；其他校准也不使用过渡。
			angle: animate ? previous.angle + 6 : new Date(tick * 1000).getSeconds() * 6,
			animate,
		};
	}, null);
	const secondMotionType = createMemo(() => {
		const motion = secondMotion();
		return motion ? (motion.animate ? "step" : "snap") : undefined;
	});
	const variant = createMemo(() => {
		switch (mode()) {
			case "worldclock":
				return getVariant(worldClock.now());
			case "alarm":
				return getVariant(alarmClock.now());
			default:
				return "light";
		}
	});
	function getAlarmHandAngles() {
		const nextAlarm = alarmClock.nextAlarm();
		const { hour, minute } = parseAlarmTime(nextAlarm?.time ?? "00:00");
		return {
			...calculateTimeAngles(alarmClock.now()),
			alarm: ((hour % 12) + minute / 60) * 30,
		};
	}

	const handAngles = createMemo<ClockHandAngles>(() => {
		switch (mode()) {
			case "worldclock":
				return calculateTimeAngles(worldClock.now());
			case "alarm":
				return getAlarmHandAngles();
			case "stopwatch":
				return {
					hour: 0,
					minute: 0,
					second: 0,
				};
			case "timer":
				return {
					hour: 0,
					// 原版表盘最多展示 60 分钟，不限制实际倒计时时长。
					minute:
						timer.status() === "running" || timer.status() === "paused"
							? 0
							: Math.min(timer.remaining() / 60_000, 60) * 6,
					second: 0,
				};
		}
	});
	const clockStyle = createMemo(() => {
		const angles = handAngles();
		const timerMotion = timerReset.motion();
		const handStyle = {
			"--hour-hand-angle": `${angles.hour}deg`,
			"--minute-hand-angle": `${angles.minute}deg`,
			"--sec-hand-angle": `${secondMotion()?.angle ?? angles.second}deg`,
			"--stopwatch-elapsed": `${stopwatchElapsedMs()}ms`,
			"--stopwatch-reset-progress": `${stopwatchReset.motion()?.progress ?? 0}`,
			"--timer-remaining": `${timerRemainingMs()}ms`,
			"--timer-reset-duration": `${timerMotion?.durationMs ?? 0}ms`,
			"--timer-reset-progress": `${timerMotion?.progress ?? 0}`,
			...(angles.alarm === undefined ? {} : { "--alarm-hand-angle": `${angles.alarm}deg` }),
		};

		return typeof local.style === "string"
			? `${local.style};${Object.entries(handStyle)
					.map(([name, value]) => `${name}:${value}`)
					.join(";")}`
			: { ...local.style, ...handStyle };
	});

	function handleMiddleButton() {
		if (mode() !== "stopwatch") return;
		switch (stopwatch.status()) {
			case "idle":
				stopwatch.startStopwatch();
				break;
			case "running":
				stopwatch.pauseStopwatch();
				break;
			case "paused":
				stopwatch.resumeStopwatch();
				break;
		}
	}

	function handleLeftButton() {
		if (mode() === "stopwatch" && stopwatch.status() === "running") stopwatch.addLap();
	}

	function handleRightButton() {
		if (mode() === "stopwatch" && stopwatch.status() === "paused") stopwatch.resetStopwatch();
	}

	function handleMinuteHandTransitionEnd(event: TransitionEvent) {
		if (event.propertyName !== "rotate" || event.pseudoElement !== "::after") return;
		if (mode() === "timer") timerReset.finishReset();
	}

	function handleSecondHandTransitionEnd(event: TransitionEvent) {
		// 指针和阴影各发一次事件，只处理指针的旋转过渡。
		if (event.propertyName !== "rotate" || event.pseudoElement !== "::after") return;
		if (mode() === "stopwatch") {
			stopwatchReset.finishReset();
			return;
		}
		const motion = secondMotion();
		if (motion?.animate && motion.angle > 0 && motion.angle % 360 === 0)
			setSecondHandResetTick(motion.tick);
	}

	return (
		<div
			ref={root}
			class={classes.root}
			data-mode={mode()}
			data-stopwatch-status={stopwatch.status()}
			{...others}
			data-variant={variant()}
			data-second-motion={secondMotionType()}
			data-stopwatch-motion={stopwatchReset.motion()?.phase}
			data-timer-status={mode() === "timer" ? timer.status() : undefined}
			data-timer-motion={timerReset.motion()?.phase}
			data-hand-page-motion={clockPageMotion.phase()}
			data-stopwatch-page-running={
				mode() === "stopwatch" && clockPageMotion.phase()
					? clockPageMotion.stopwatchRunning()
					: undefined
			}
			data-timer-page-running={
				mode() === "timer" && clockPageMotion.phase() ? clockPageMotion.timerRunning() : undefined
			}
			style={clockStyle()}
		>
			<div class={classes.alarm_ears_stub}>
				<button type="button" class={classes.left_ear}></button>
				<button type="button" class={classes.right_ear}></button>
			</div>

			<div class={classes.stopwatch_btns_stub}>
				<button
					type="button"
					aria-label={
						stopwatch.status() === "running"
							? "暂停"
							: stopwatch.status() === "paused"
								? "继续"
								: "开始"
					}
					class={classes.button_stopwatch_top_mid}
					onClick={handleMiddleButton}
				/>
				<button
					type="button"
					aria-label="打点"
					aria-disabled={stopwatch.status() !== "running"}
					class={classes.button_stopwatch_top_left}
					onClick={handleLeftButton}
				/>
				<button
					type="button"
					aria-label="复位"
					aria-disabled={stopwatch.status() !== "paused"}
					class={classes.button_stopwatch_top_right}
					onClick={handleRightButton}
				/>
			</div>

			<div class={classes.clock_white_frame} />
			<div class={classes.clock_black_dial} />
			<div class={classes.clock_pannel_degree} />

			<StopwatchStatusIcon active={local.mode === "stopwatch" && mode() === "stopwatch"} />

			<span aria-hidden class={classes.digit_top} />
			<span aria-hidden class={classes.digit_right} />

			<div class={classes.drawable__alarmpointer} />
			<div class={classes.drawable__hour_hand} />
			<div
				ref={minuteHand}
				class={classes.drawable__minute_hand}
				onTransitionEnd={handleMinuteHandTransitionEnd}
			/>
			<div class={classes.drawable__hand_center} />
			<div
				ref={secondHand}
				class={classes.drawable__sec_hand}
				onTransitionEnd={handleSecondHandTransitionEnd}
			/>
			<div class={classes.drawable__hand_center_middle} />
		</div>
	);
}
