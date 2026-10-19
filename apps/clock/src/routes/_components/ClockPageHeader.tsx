import { createContext, type JSX, useContext } from "solid-js";
import { Portal } from "solid-js/web";

const ClockPageHeaderContext = createContext<HTMLElement>();

interface ClockPageHeaderProps {
	children: JSX.Element;
}

interface ClockPageHeaderHostProps extends ClockPageHeaderProps {
	class?: string;
}

export function ClockPageHeaderHost(props: ClockPageHeaderHostProps) {
	const mount = (<header class={props.class} />) as HTMLElement;

	return (
		<ClockPageHeaderContext.Provider value={mount}>
			{mount}
			{props.children}
		</ClockPageHeaderContext.Provider>
	);
}

export default function ClockPageHeader(props: ClockPageHeaderProps) {
	const mount = useContext(ClockPageHeaderContext)!;

	return <Portal mount={mount}>{props.children}</Portal>;
}
