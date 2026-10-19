import { createContext, type JSX, useContext } from "solid-js";
import { Portal } from "solid-js/web";

const ClockPageDescriptionContext = createContext<HTMLElement>();

interface ClockPageDescriptionProps {
	children: JSX.Element;
}

interface ClockStageHostProps extends ClockPageDescriptionProps {
	clock: JSX.Element;
	class?: string;
	descriptionClass?: string;
}

export function ClockStageHost(props: ClockStageHostProps) {
	const mount = (<div class={props.descriptionClass} />) as HTMLElement;

	return (
		<ClockPageDescriptionContext.Provider value={mount}>
			<div class={props.class}>
				{props.clock}
				{mount}
			</div>
			{props.children}
		</ClockPageDescriptionContext.Provider>
	);
}

export default function ClockPageDescription(props: ClockPageDescriptionProps) {
	const mount = useContext(ClockPageDescriptionContext)!;

	return <Portal mount={mount}>{props.children}</Portal>;
}
