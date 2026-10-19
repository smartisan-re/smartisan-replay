import {
	createContext,
	createEffect,
	createMemo,
	createSignal,
	on,
	onCleanup,
	useContext,
	type Accessor,
	type JSX,
} from "solid-js";
import timerRingtoneUrl from "../../../assets/generated/timer.mp3?url";
import { playRingtone, prepareRingtone } from "../../utils/ringtone";
import { useClockNow } from "../ClockRuntimeProvider";

export type TimerStatus = "idle" | "running" | "paused" | "adjusting";

type TimerState = {
	remainingAtStart: number;
	duration: number;
} & (
	| { status: "running"; deadline: number }
	| { status: "idle" | "paused"; deadline: null }
	| { status: "adjusting"; deadline: null; resumeStatus: "running" | "paused" }
);

interface TimerContextValue {
	status: Accessor<TimerStatus>;
	remaining: Accessor<number>;
	completedDuration: Accessor<number | undefined>;
	dismissCompletion: () => void;
	pauseTimer: () => void;
	resumeTimer: () => void;
	resetTimer: () => void;
	beginAdjustment: () => void;
	setAdjustmentSeconds: (totalSeconds: number) => void;
	finishAdjustment: () => void;
}

const TimerContext = createContext<TimerContextValue>();

interface TimerProviderProps {
	children?: JSX.Element;
}

export function TimerProvider(props: TimerProviderProps) {
	const now = useClockNow();
	const [state, setState] = createSignal<TimerState>({
		status: "idle",
		deadline: null,
		remainingAtStart: 0,
		duration: 0,
	});
	const [completedDuration, setCompletedDuration] = createSignal<number>();
	const status = () => state().status;
	const remaining = createMemo(() => {
		// 共享采样只触发刷新；计算时读取当前时间，与开始、继续的取时一致。
		now();
		return remainingTimerTime();
	});

	function remainingTimerTime() {
		const current = state();
		if (current.status === "running") {
			return Math.max(0, current.deadline - Date.now());
		}
		return current.remainingAtStart;
	}

	function completeTimer(current: Extract<TimerState, { status: "running" }>) {
		// 计时器先归零；结束提醒独立保留本轮设定时长，直到用户确认。
		resetTimer();
		setCompletedDuration(current.duration);
	}

	function dismissCompletion() {
		setCompletedDuration(undefined);
	}

	function pauseTimer() {
		const current = state();
		if (current.status !== "running") return;
		const remainingAtStart = remainingTimerTime();
		if (remainingAtStart === 0) {
			completeTimer(current);
			return;
		}
		setState({ ...current, status: "paused", deadline: null, remainingAtStart });
	}

	function resumeTimer() {
		const current = state();
		if (current.status !== "paused") return;
		prepareRingtone(timerRingtoneUrl);
		setState({
			...current,
			status: "running",
			deadline: Date.now() + current.remainingAtStart,
		});
	}

	function resetTimer() {
		setState({
			status: "idle",
			deadline: null,
			remainingAtStart: 0,
			duration: 0,
		});
	}

	function beginAdjustment() {
		const current = state();
		setState({
			status: "adjusting",
			deadline: null,
			remainingAtStart: remainingTimerTime(),
			duration: current.duration,
			resumeStatus: current.status === "paused" ? "paused" : "running",
		});
	}

	function setAdjustmentSeconds(totalSeconds: number) {
		// 滚轮提供 0 到 60 分钟的整分钟值，无需重复校验内部输入。
		setState((current) => ({
			...current,
			remainingAtStart: totalSeconds * 1000,
		}));
	}

	function finishAdjustment() {
		const current = state();
		if (current.status !== "adjusting") return;
		if (current.remainingAtStart === 0) {
			resetTimer();
			return;
		}
		const remainingAtStart = current.remainingAtStart;
		// 重新拖动滚尺建立新一轮时长；暂停、继续只更新剩余时间。
		const duration = remainingAtStart;
		if (current.resumeStatus === "running") prepareRingtone(timerRingtoneUrl);
		setState(
			current.resumeStatus === "paused"
				? { duration, remainingAtStart, status: "paused", deadline: null }
				: {
						duration,
						remainingAtStart,
						status: "running",
						deadline: Date.now() + remainingAtStart,
					},
		);
	}

	createEffect(() => {
		const current = state();
		if (current.status === "running" && remaining() === 0) {
			completeTimer(current);
		}
	});

	createEffect(
		on(completedDuration, (duration) => {
			if (duration === undefined) return;
			let stopRingtone: (() => void) | undefined;
			// 沿用原版 CountDownService 的 600ms 延迟，不设响铃时长上限。
			const timeout = setTimeout(() => {
				stopRingtone = playRingtone(timerRingtoneUrl, { loop: true });
			}, 600);
			onCleanup(() => {
				clearTimeout(timeout);
				stopRingtone?.();
			});
		}),
	);

	return (
		<TimerContext.Provider
			value={{
				status,
				remaining,
				completedDuration,
				dismissCompletion,
				pauseTimer,
				resumeTimer,
				resetTimer,
				beginAdjustment,
				setAdjustmentSeconds,
				finishAdjustment,
			}}
		>
			{props.children}
		</TimerContext.Provider>
	);
}

export function useTimer() {
	const timer = useContext(TimerContext);
	if (!timer) throw new Error("useTimer must be used inside TimerProvider");
	return timer;
}
