import { createContext, createSignal, useContext, type Accessor, type JSX } from "solid-js";
import { useClockNow } from "../ClockRuntimeProvider";

export type StopwatchStatus = "idle" | "running" | "paused";

type StopwatchState = {
	elapsedBeforeStart: number;
} & ({ status: "running"; startedAt: number } | { status: "idle" | "paused"; startedAt: null });

export interface LapRecord {
	id: number;
	total: number;
}

interface StopwatchContextValue {
	status: Accessor<StopwatchStatus>;
	elapsed: Accessor<number>;
	laps: Accessor<LapRecord[]>;
	startStopwatch: () => void;
	pauseStopwatch: () => void;
	resumeStopwatch: () => void;
	resetStopwatch: () => void;
	addLap: () => void;
}

const StopwatchContext = createContext<StopwatchContextValue>();

interface StopwatchProviderProps {
	children?: JSX.Element;
}

export function StopwatchProvider(props: StopwatchProviderProps) {
	const now = useClockNow();
	const [state, setState] = createSignal<StopwatchState>({
		status: "idle",
		startedAt: null,
		elapsedBeforeStart: 0,
	});
	const [laps, setLaps] = createSignal<LapRecord[]>([]);
	const status = () => state().status;
	const elapsed = () => {
		// 共享采样触发订阅更新；每次读取都计算最新时间，页面可独立按帧采样。
		now();
		return elapsedStopwatchTime();
	};

	function elapsedStopwatchTime() {
		const current = state();
		if (current.status !== "running") {
			return current.elapsedBeforeStart;
		}
		return current.elapsedBeforeStart + Date.now() - current.startedAt;
	}

	function startStopwatch() {
		if (state().status !== "idle") return;
		setLaps([]);
		setState({ status: "running", startedAt: Date.now(), elapsedBeforeStart: 0 });
	}

	function pauseStopwatch() {
		if (state().status !== "running") return;
		setState({
			status: "paused",
			startedAt: null,
			elapsedBeforeStart: elapsedStopwatchTime(),
		});
	}

	function resumeStopwatch() {
		if (state().status !== "paused") return;
		setState((current) => ({ ...current, status: "running", startedAt: Date.now() }));
	}

	function resetStopwatch() {
		setState({ status: "idle", startedAt: null, elapsedBeforeStart: 0 });
		setLaps([]);
	}

	function addLap() {
		if (state().status !== "running") return;
		const total = elapsedStopwatchTime();
		setLaps((current) => [...current, { id: current.length + 1, total }]);
	}

	return (
		<StopwatchContext.Provider
			value={{
				status,
				elapsed,
				laps,
				startStopwatch,
				pauseStopwatch,
				resumeStopwatch,
				resetStopwatch,
				addLap,
			}}
		>
			{props.children}
		</StopwatchContext.Provider>
	);
}

export function useStopwatch() {
	const stopwatch = useContext(StopwatchContext);
	if (!stopwatch) throw new Error("useStopwatch must be used inside StopwatchProvider");
	return stopwatch;
}
