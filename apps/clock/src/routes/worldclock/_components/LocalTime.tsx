import classes from "./LocalTime.module.scss";

interface LocalTimeProps {
	label: string;
	date: string;
}

export default function LocalTime(props: LocalTimeProps) {
	return (
		<section class={classes.root}>
			<h2 class={classes.label}>{props.label}</h2>
			<time class={classes.info}>{props.date}</time>
		</section>
	);
}
