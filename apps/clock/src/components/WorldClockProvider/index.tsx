import { createContext, createSignal, useContext, type Accessor, type JSX } from "solid-js";
import { WORLD_CLOCK_CITIES, type WorldClockCity } from "../../utils/world-clock-cities";
import { useClockNow } from "../ClockRuntimeProvider";

const DEFAULT_CITY_IDS = ["201000197", "201000135", "201000071"] as const;

interface WorldClockContextValue {
	now: Accessor<number>;
	aligned: Accessor<boolean>;
	setAligned: (aligned: boolean) => void;
	cities: Accessor<readonly WorldClockCity[]>;
	addCity: (city: WorldClockCity) => void;
	removeCity: (id: string) => void;
}

const WorldClockContext = createContext<WorldClockContextValue>();

interface WorldClockProviderProps {
	children?: JSX.Element;
}

export function WorldClockProvider(props: WorldClockProviderProps) {
	const now = useClockNow();
	// 对齐交互待定，保留状态，默认对齐。
	const [aligned, setAligned] = createSignal(true);
	const [cities, setCities] = createSignal<readonly WorldClockCity[]>(
		DEFAULT_CITY_IDS.map((id) => WORLD_CLOCK_CITIES.find((city) => city.id === id)!),
	);

	function addCity(city: WorldClockCity) {
		setCities((current) => [...current, city]);
	}

	function removeCity(id: string) {
		setCities((current) => current.filter((city) => city.id !== id));
	}

	return (
		<WorldClockContext.Provider value={{ now, aligned, setAligned, cities, addCity, removeCity }}>
			{props.children}
		</WorldClockContext.Provider>
	);
}

export function useWorldClock() {
	const worldClock = useContext(WorldClockContext);
	if (!worldClock) throw new Error("useWorldClock must be used inside WorldClockProvider");
	return worldClock;
}
