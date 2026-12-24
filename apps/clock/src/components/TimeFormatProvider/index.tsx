import { createContext, createSignal, useContext, type Accessor, type JSX } from "solid-js";

interface TimeFormatContextValue {
	hour12: Accessor<boolean>;
	setHour12: (hour12: boolean) => void;
}

const TimeFormatContext = createContext<TimeFormatContextValue>();

interface TimeFormatProviderProps {
	children?: JSX.Element;
}

export function TimeFormatProvider(props: TimeFormatProviderProps) {
	const [hour12, setHour12] = createSignal(true);

	return (
		<TimeFormatContext.Provider value={{ hour12, setHour12 }}>
			{props.children}
		</TimeFormatContext.Provider>
	);
}

export function useTimeFormat() {
	const timeFormat = useContext(TimeFormatContext);
	if (!timeFormat) throw new Error("useTimeFormat must be used inside TimeFormatProvider");
	return timeFormat;
}
