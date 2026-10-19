import classes from "./ClockTimeReadout.module.scss";

interface ClockTimeReadoutProps {
	time: string;
	label: string;
}

export default function ClockTimeReadout(props: ClockTimeReadoutProps) {
	return (
		<div class={classes.root}>
			<output class={classes.time} aria-label={props.label}>
				{props.time}
			</output>
		</div>
	);
}
