import {
	createContext,
	createSignal,
	onCleanup,
	onMount,
	useContext,
	type Accessor,
	type JSX,
} from "solid-js";

const ClockRuntimeContext = createContext<Accessor<number>>();

interface ClockRuntimeProviderProps {
	children?: JSX.Element;
}

export function ClockRuntimeProvider(props: ClockRuntimeProviderProps) {
	const [now, setNow] = createSignal(Date.now());

	onMount(() => {
		const interval = setInterval(() => setNow(Date.now()), 100);
		onCleanup(() => clearInterval(interval));
	});

	return <ClockRuntimeContext.Provider value={now}>{props.children}</ClockRuntimeContext.Provider>;
}

export function useClockNow() {
	const now = useContext(ClockRuntimeContext);
	if (!now) throw new Error("useClockNow must be used inside ClockRuntimeProvider");
	return now;
}
